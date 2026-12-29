import { Award, Leaf, Sun, Truck } from "lucide-react";

const features = [
  { icon: Award, title: "Best Quality", desc: "100% Guarantee" },
  { icon: Leaf, title: "100% Pure", desc: "No Milawat, No Artificial Colour" },
  { icon: Sun, title: "Farm Fresh", desc: "Freshly Ground Daily" },
  { icon: Truck, title: "Free Delivery", desc: "₹499+ orders par" },
];

export default function Features() {
  return (
    <section className="py-10 bg-white border-y border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {features.map((f, i) => (
            <div key={i} className="flex items-center gap-3.5">
              <div className="w-12 h-12 bg-gradient-to-br from-green-50 to-[#fbf7ef] border border-[#e7f0e9] rounded-xl flex items-center justify-center flex-shrink-0">
                <f.icon className="w-5 h-5 text-[#16a34a]" />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 text-sm">{f.title}</h4>
                <p className="text-xs text-gray-500 mt-0.5">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
