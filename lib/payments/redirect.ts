import type { InitiatePaymentResult } from "@/lib/actions/payments"

/** Send the browser to the payment gateway. Returns false if there is nowhere to go. */
export function redirectToGateway(initiated: InitiatePaymentResult): boolean {
  if (initiated.esewaForm) {
    // eSewa requires a signed form POST.
    const form = document.createElement("form")
    form.method = "POST"
    form.action = initiated.esewaForm.endpoint
    for (const [name, value] of Object.entries(initiated.esewaForm.fields)) {
      const input = document.createElement("input")
      input.type = "hidden"
      input.name = name
      input.value = value
      form.appendChild(input)
    }
    document.body.appendChild(form)
    form.submit()
    return true
  }
  if (initiated.redirectUrl) {
    window.location.href = initiated.redirectUrl
    return true
  }
  return false
}
