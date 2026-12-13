import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { createDb, applyMigration, migrationFiles, as, rows, one, createUser, SHIPPING } from "./helpers/db.mjs"

let db
let admin

before(async () => {
  db = await createDb()
  admin = await createUser(db, { role: "admin" })
})
after(() => db.close())

async function createVendor({ commission = 10, charge = 0, threshold = 0 } = {}) {
  const userId = await createUser(db, { role: "vendor" })
  const { id } = await one(
    db,
    `INSERT INTO vendors (user_id, store_name, slug, status, commission_rate, delivery_charge,
       free_delivery_threshold, pan_number, self_delivery_confirmed)
     VALUES ($1, 'Store', $2, 'approved', $3, $4, $5, 'PAN-SECRET', true) RETURNING id`,
    [userId, randomUUID(), commission, charge, threshold],
  )
  return { id, userId }
}

async function createProduct(vendor, { price = 1000, stock = 10 } = {}) {
  const { id } = await one(
    db,
    `INSERT INTO products (name, price, vendor_id, stock_quantity, approval_status, is_active, product_status)
     VALUES ('Cable ' || gen_random_uuid(), $1, $2, $3, 'approved', true, 'published') RETURNING id`,
    [price, vendor?.id ?? null, stock],
  )
  return id
}

const addToCart = (buyer, productId, quantity = 1, variants = null) =>
  as(db, buyer, () =>
    db.query(
      `INSERT INTO cart_items (user_id, product_id, quantity, variant_selections) VALUES ($1, $2, $3, $4)`,
      [buyer, productId, quantity, variants && JSON.stringify(variants)],
    ),
  )

async function placeOrder(buyer, { method = "cod", delivery = "standard", promo = null } = {}) {
  return as(db, buyer, async () => {
    const r = await one(db, `SELECT place_order($1, $2, $3, NULL, $4) AS r`, [
      JSON.stringify(SHIPPING),
      method,
      delivery,
      promo,
    ])
    return r.r
  })
}

async function newOrder({ quantity = 2, price = 1000, stock = 10, method = "cod", vendor, promo } = {}) {
  vendor ??= await createVendor()
  const buyer = await createUser(db)
  const product = await createProduct(vendor, { price, stock })
  await addToCart(buyer, product, quantity)
  const { order_id: orderId, total } = await placeOrder(buyer, { method, promo })
  const { id: suborderId } = await one(db, `SELECT id FROM suborders WHERE order_id = $1`, [orderId])
  return { vendor, buyer, product, orderId, suborderId, total: Number(total) }
}

const advance = (userId, suborderId, status) =>
  as(db, userId, () => db.query(`SELECT advance_suborder_status($1, $2)`, [suborderId, status]))

async function deliver(order) {
  for (const status of ["accepted", "processing", "ready_for_delivery", "out_for_delivery", "delivered"]) {
    await advance(order.vendor.userId, order.suborderId, status)
  }
}

const stockOf = async (id) => (await one(db, `SELECT stock_quantity AS s FROM products WHERE id = $1`, [id])).s
const orderOf = (id) => one(db, `SELECT * FROM orders WHERE id = $1`, [id])
const balanceOf = async (vendorId) =>
  Number((await one(db, `SELECT balance FROM seller_wallets WHERE vendor_id = $1`, [vendorId]))?.balance ?? 0)

// ---------------------------------------------------------------------------
test("every migration can be run a second time", async () => {
  for (const file of migrationFiles()) await applyMigration(db, file)
})

test("clients cannot write orders, wallets or stock directly", async () => {
  const vendor = await createVendor()
  const buyer = await createUser(db)
  const product = await createProduct(vendor)
  await assert.rejects(
    as(db, buyer, () =>
      db.query(
        `INSERT INTO orders (user_id, total_amount, shipping_address, payment_status, status)
         VALUES ($1, 1, '{}', 'paid', 'delivered')`,
        [buyer],
      ),
    ),
    /row-level security/,
  )
  for (const user of [null, buyer, vendor.userId]) {
    for (const call of [
      `SELECT credit_vendor_wallet('${vendor.id}', 1000000, NULL, NULL, 'x', 'sale', NULL)`,
      `SELECT debit_vendor_wallet('${vendor.id}', 1, NULL, NULL, 'x', 'payout', NULL)`,
      `SELECT increment_stock('${product}', 100)`,
      `SELECT decrement_stock('${product}', 1)`,
      `SELECT settle_suborder('${randomUUID()}')`,
    ]) {
      await assert.rejects(as(db, user, () => db.query(call)), /permission denied/, call)
    }
  }
  const transition = (user, status) =>
    as(db, user, () => db.query(`SELECT transition_product_status($1, $2)`, [product, status]))
  await assert.rejects(transition(null, "suspended"), /permission denied/)
  await assert.rejects(transition(buyer, "suspended"), /Not authorised/)
  await assert.rejects(transition(vendor.userId, "suspended"), /Not authorised/)
  assert.equal((await one(db, `SELECT product_status AS s FROM products WHERE id = $1`, [product])).s, "published")
})

test("a user cannot make themselves admin or spoof their email", async () => {
  const user = await createUser(db)
  await as(db, user, () => db.query(`UPDATE profiles SET role = 'admin', email = 'boss@x.com' WHERE id = $1`, [user]))
  const profile = await one(db, `SELECT role, email FROM profiles WHERE id = $1`, [user])
  assert.equal(profile.role, "user")
  assert.notEqual(profile.email, "boss@x.com")
})

test("seller identity documents are private", async () => {
  const vendor = await createVendor()
  const stranger = await createUser(db)
  for (const user of [null, stranger]) {
    await assert.rejects(
      as(db, user, () => db.query(`SELECT pan_number FROM vendors WHERE id = $1`, [vendor.id])),
      /permission denied/,
    )
    await assert.rejects(
      as(db, user, () => db.query(`SELECT * FROM vendors WHERE id = $1`, [vendor.id])),
      /permission denied/,
    )
  }
  // The public storefront still works.
  const publicRow = await as(db, null, () => one(db, `SELECT store_name FROM vendors WHERE id = $1`, [vendor.id]))
  assert.equal(publicRow.store_name, "Store")

  const own = await as(db, vendor.userId, () => rows(db, `SELECT * FROM vendor_records(p_user_id => $1)`, [vendor.userId]))
  assert.equal(own[0].pan_number, "PAN-SECRET")
  const asAdmin = await as(db, admin, () => rows(db, `SELECT * FROM vendor_records()`))
  assert.ok(asAdmin.length >= 1)
  const snooping = await as(db, stranger, () => rows(db, `SELECT * FROM vendor_records(p_vendor_id => $1)`, [vendor.id]))
  assert.equal(snooping.length, 0)
})

test("placing an order prices it on the server and keeps the chosen variant", async () => {
  const vendor = await createVendor()
  const buyer = await createUser(db)
  const product = await createProduct(vendor, { price: 1000, stock: 10 })
  await addToCart(buyer, product, 2, { color: "Black" })
  const placed = await placeOrder(buyer)
  // 2000 + 150 delivery + 13% VAT
  assert.equal(Number(placed.total), 2410)
  assert.equal(await stockOf(product), 8)
  assert.equal((await rows(db, `SELECT 1 FROM cart_items WHERE user_id = $1`, [buyer])).length, 0)
  const item = await one(db, `SELECT variant_selections, price FROM order_items WHERE order_id = $1`, [placed.order_id])
  assert.deepEqual(item.variant_selections, { color: "Black" })
  const sub = await one(db, `SELECT commission_amount FROM suborders WHERE order_id = $1`, [placed.order_id])
  assert.equal(Number(sub.commission_amount), 200)
})

test("a failed order changes nothing", async () => {
  const vendor = await createVendor()
  const buyer = await createUser(db)
  const product = await createProduct(vendor, { stock: 1 })
  await addToCart(buyer, product, 2)
  await assert.rejects(placeOrder(buyer), /only 1 in stock/)
  assert.equal(await stockOf(product), 1)
  assert.equal((await rows(db, `SELECT 1 FROM orders WHERE user_id = $1`, [buyer])).length, 0)
})

test("unverified email and negative quantities are refused", async () => {
  const product = await createProduct(await createVendor())
  const unverified = await createUser(db, { confirmed: false })
  await addToCart(unverified, product)
  await assert.rejects(placeOrder(unverified), /verify your email/)
  const buyer = await createUser(db)
  await assert.rejects(addToCart(buyer, product, -5), /check constraint/)
})

test("delivery credits the seller once, net of commission, and completes the order", async () => {
  const order = await newOrder()
  await deliver(order)
  // 2000 goods + 150 delivery - 200 commission
  assert.equal(await balanceOf(order.vendor.id), 1950)
  const master = await orderOf(order.orderId)
  assert.equal(master.status, "delivered")
  assert.equal(master.payment_status, "paid")
})

test("sellers see only their own orders, and cannot refund them", async () => {
  const order = await newOrder()
  const other = await createVendor()
  const visible = await as(db, order.vendor.userId, () =>
    rows(db, `SELECT shipping_address FROM orders WHERE id = $1`, [order.orderId]),
  )
  assert.equal(visible[0].shipping_address.city, "Kathmandu")
  const hidden = await as(db, other.userId, () => rows(db, `SELECT 1 FROM orders WHERE id = $1`, [order.orderId]))
  assert.equal(hidden.length, 0)
  await assert.rejects(advance(other.userId, order.suborderId, "accepted"), /Not authorized/)
  await assert.rejects(advance(order.buyer, order.suborderId, "accepted"), /Not authorized/)
  await deliver(order)
  await assert.rejects(advance(order.vendor.userId, order.suborderId, "returned"), /handled by the platform/)
})

test("cancelling an order cancels the seller part and restores stock once", async () => {
  const order = await newOrder({ quantity: 3 })
  assert.equal(await stockOf(order.product), 7)
  const stranger = await createUser(db)
  const cancel = (user) => as(db, user, () => db.query(`SELECT cancel_order($1, 'changed my mind')`, [order.orderId]))
  await assert.rejects(cancel(stranger), /Order not found/)
  await cancel(order.buyer)
  assert.equal(await stockOf(order.product), 10)
  assert.equal((await orderOf(order.orderId)).status, "cancelled")
  assert.equal((await one(db, `SELECT status FROM suborders WHERE id = $1`, [order.suborderId])).status, "cancelled")
  await assert.rejects(cancel(order.buyer))
  assert.equal(await stockOf(order.product), 10)
  await assert.rejects(advance(order.vendor.userId, order.suborderId, "accepted"), /Cannot move/)
})

test("return and refund reverses the seller's earnings", async () => {
  const order = await newOrder()
  const request = () =>
    as(db, order.buyer, async () =>
      (await one(db, `SELECT request_return($1, 'Damaged') AS id`, [order.suborderId])).id,
    )
  await assert.rejects(request(), /Only delivered/)
  await deliver(order)
  const id = await request()
  await assert.rejects(request(), /already been requested|Only delivered/)

  const review = (user, action, ref = null) =>
    as(db, user, () => db.query(`SELECT review_return($1, $2, NULL, $3, true)`, [id, action, ref]))
  await assert.rejects(review(order.buyer, "approve"), /Admin access/)
  await assert.rejects(review(order.vendor.userId, "approve"), /Admin access/)
  await assert.rejects(review(admin, "refund", "TXN-1"), /not ready/)
  await review(admin, "approve")
  await assert.rejects(review(admin, "refund"), /reference/)
  await review(admin, "refund", "TXN-1")

  assert.equal(await balanceOf(order.vendor.id), 0)
  assert.equal(await stockOf(order.product), 10)
  const master = await orderOf(order.orderId)
  assert.equal(master.status, "refunded")
  assert.equal(master.payment_status, "refunded")
  const record = await one(db, `SELECT refund_amount FROM return_requests WHERE id = $1`, [id])
  assert.equal(Number(record.refund_amount), 2410)
})

test("the return window closes after 7 days", async () => {
  const order = await newOrder()
  await deliver(order)
  await db.query(`UPDATE suborders SET delivered_at = now() - interval '8 days' WHERE id = $1`, [order.suborderId])
  await assert.rejects(
    as(db, order.buyer, () => db.query(`SELECT request_return($1, 'Damaged')`, [order.suborderId])),
    /window has closed/,
  )
})

test("promo codes apply server-side and are not listable by buyers", async () => {
  const vendor = await createVendor()
  await db.query(
    `INSERT INTO promo_codes (code, discount_type, discount_value, max_uses) VALUES ('SAVE10', 'percentage', 10, 1)`,
  )
  const buyer = await createUser(db)
  const listed = await as(db, buyer, () => rows(db, `SELECT * FROM promo_codes`))
  assert.equal(listed.length, 0)

  const first = await newOrder({ vendor, promo: "save10" })
  // (2000 - 200) * 1.13 + 150
  assert.equal(first.total, 2184)
  const sub = await one(db, `SELECT discount_amount, commission_amount FROM suborders WHERE id = $1`, [first.suborderId])
  // A platform-wide code is funded by the platform: the seller's share is untouched.
  assert.equal(Number(sub.discount_amount), 0)
  assert.equal(Number(sub.commission_amount), 200)
  await assert.rejects(newOrder({ vendor, promo: "SAVE10" }), /usage limit/)
  await assert.rejects(newOrder({ vendor, promo: "NOPE" }), /Invalid promo code/)

  // Cancelling gives the use back.
  await as(db, first.buyer, () => db.query(`SELECT cancel_order($1)`, [first.orderId]))
  assert.equal((await one(db, `SELECT used_count FROM promo_codes WHERE code = 'SAVE10'`)).used_count, 0)
})

test("a seller's own promo code comes out of that seller's share only", async () => {
  const vendor = await createVendor()
  await db.query(
    `INSERT INTO promo_codes (code, discount_type, discount_value, vendor_id) VALUES ('SHOP10', 'percentage', 10, $1)`,
    [vendor.id],
  )
  await assert.rejects(newOrder({ promo: "SHOP10" }), /does not apply/)
  const order = await newOrder({ vendor, promo: "SHOP10" })
  const sub = await one(db, `SELECT discount_amount, commission_amount FROM suborders WHERE id = $1`, [order.suborderId])
  assert.equal(Number(sub.discount_amount), 200)
  assert.equal(Number(sub.commission_amount), 180)
  await deliver(order)
  // 2000 - 200 + 150 - 180
  assert.equal(await balanceOf(vendor.id), 1770)
})

test("unpaid online orders cannot be fulfilled", async () => {
  const order = await newOrder({ method: "esewa" })
  await assert.rejects(advance(order.vendor.userId, order.suborderId, "accepted"), /not been paid/)
  await db.query(`UPDATE orders SET payment_status = 'paid' WHERE id = $1`, [order.orderId])
  await advance(order.vendor.userId, order.suborderId, "accepted")
  await advance(order.vendor.userId, order.suborderId, "cancelled")
  // Money was taken, so a refund is queued.
  const queued = await one(db, `SELECT kind, status FROM return_requests WHERE order_id = $1`, [order.orderId])
  assert.deepEqual(queued, { kind: "cancellation", status: "pending" })
})

test("payouts: request, approve, complete", async () => {
  const order = await newOrder()
  await deliver(order)
  const request = (amount) =>
    as(db, order.vendor.userId, async () =>
      (await one(db, `SELECT request_payout($1, 'bank_transfer') AS id`, [amount])).id,
    )
  await assert.rejects(request(5000), /Insufficient/)
  const id = await request(1000)
  await assert.rejects(request(100), /in progress/)
  const process = (user, status) => as(db, user, () => db.query(`SELECT process_payout($1, $2)`, [id, status]))
  await assert.rejects(process(order.vendor.userId, "approved"), /Admin access/)
  await assert.rejects(process(admin, "completed"), /Cannot move payout/)
  await process(admin, "approved")
  await process(admin, "completed")
  assert.equal(await balanceOf(order.vendor.id), 950)
})

test("notifications and audit entries cannot be forged", async () => {
  const attacker = await createUser(db)
  const victim = await createUser(db)
  await assert.rejects(
    as(db, attacker, () =>
      db.query(`INSERT INTO notifications (user_id, title, message, type) VALUES ($1, 'a', 'b', 'order')`, [victim]),
    ),
    /row-level security/,
  )
  const forge = (user) =>
    as(db, user, () => db.query(`SELECT create_audit_log('payout.approved', 'payout', NULL, NULL, NULL, NULL)`))
  await assert.rejects(forge(null), /permission denied/)
  await forge(attacker) // silently ignored for buyers
  assert.equal((await rows(db, `SELECT 1 FROM audit_logs WHERE actor_id = $1`, [attacker])).length, 0)
})

test("account deletion waits for open orders, then removes personal data", async () => {
  const order = await newOrder()
  const remove = () => as(db, order.buyer, () => db.query(`SELECT delete_my_account()`))
  await assert.rejects(remove(), /orders in progress/)
  await deliver(order)
  await remove()
  assert.equal((await rows(db, `SELECT 1 FROM profiles WHERE id = $1`, [order.buyer])).length, 0)
  const kept = await orderOf(order.orderId)
  assert.equal(kept.user_id, null)
  assert.deepEqual(kept.shipping_address, { deleted: true })
})

test("newsletter signup validates and de-duplicates, and the list is private", async () => {
  const subscribe = (email) => as(db, null, () => db.query(`SELECT subscribe_newsletter($1)`, [email]))
  await assert.rejects(subscribe("nope"), /valid email/)
  await subscribe("A@Example.com")
  await subscribe("a@example.com")
  assert.equal((await rows(db, `SELECT * FROM newsletter_subscribers`)).length, 1)
  const leaked = await as(db, null, () => rows(db, `SELECT * FROM newsletter_subscribers`)).catch(() => [])
  assert.equal(leaked.length, 0)
})

test("the admin setup check sees an existing admin, and no one else can become one", async () => {
  const user = await createUser(db)
  const exists = await as(db, user, () => one(db, `SELECT admin_exists() AS e`))
  assert.equal(exists.e, true)
  await as(db, user, () =>
    db.query(
      `INSERT INTO profiles (id, email, role) VALUES ($1, 'x@y.z', 'admin')
       ON CONFLICT (id) DO UPDATE SET role = excluded.role`,
      [user],
    ),
  )
  assert.equal((await one(db, `SELECT role FROM profiles WHERE id = $1`, [user])).role, "user")
})

test("home page numbers are counted from the data, and visitors get totals only", async () => {
  const stats = () => as(db, null, async () => (await one(db, `SELECT marketplace_stats() AS s`)).s)
  const before = await stats()

  const order = await newOrder()
  assert.equal((await stats()).customers, before.customers, "an undelivered order is not a customer served")
  await deliver(order)
  await createProduct(null)
  const hidden = await createProduct(null)
  await db.query(`UPDATE products SET is_active = false WHERE id = $1`, [hidden])

  const after = await stats()
  assert.equal(after.customers, before.customers + 1)
  assert.equal(after.vendors, before.vendors + 1)
  assert.equal(after.products, before.products + 2)

  await db.query(`UPDATE homepage_content SET is_active = false WHERE section_type = 'stats'`)
  assert.equal((await stats()).visible, false)
  await db.query(`UPDATE homepage_content SET is_active = true WHERE section_type = 'stats'`)
})

test("no invented figures are left in the seeded content", async () => {
  const content = JSON.stringify(await rows(db, `SELECT * FROM homepage_content`))
  assert.doesNotMatch(content, /10,000|10000|500\+|Trusted by Thousands|Rs\. 2000/)
})

