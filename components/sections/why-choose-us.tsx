import { Shield, Truck, Headphones, CreditCard, RotateCcw, Banknote } from "lucide-react"

export function WhyChooseUs() {
  const features = [
    {
      icon: Shield,
      title: "Genuine Products",
      description: "Authentic accessories from authorized distributors with manufacturer warranty",
    },
    {
      icon: Truck,
      title: "Fast Delivery",
      description: "Kathmandu same-day, nationwide 2-5 days. Free on orders above Rs. 5,000",
    },
    {
      icon: Headphones,
      title: "Dedicated Support",
      description: "Real people ready to help via phone, email, or social media",
    },
    {
      icon: CreditCard,
      title: "Flexible Payments",
      description: "Cash on Delivery, eSewa, Khalti, and bank transfer accepted",
    },
    {
      icon: RotateCcw,
      title: "7-Day Returns",
      description: "Not satisfied? Return within 7 days for a full refund or exchange",
    },
    {
      icon: Banknote,
      title: "Competitive Prices",
      description: "Direct partnerships with brands mean better prices for you",
    },
  ]

  return (
    <section className="py-14 lg:py-20 border-t">
      <div className="container mx-auto px-4">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-1.5">Why Us</p>
          <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">Built for Nepal</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
          {features.map((feature, index) => (
            <div key={index} className="flex gap-4">
              <div className="h-9 w-9 rounded-md bg-muted flex items-center justify-center shrink-0">
                <feature.icon className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h3 className="text-sm font-semibold mb-1">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
