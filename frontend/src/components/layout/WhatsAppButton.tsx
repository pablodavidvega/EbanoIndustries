import { whatsappLink } from "@/lib/site";
import { WhatsAppIcon } from "@/components/icons";

export default function WhatsAppButton() {
  return (
    <a
      href={whatsappLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
      className="group fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-[#25D366] p-3.5 text-white shadow-[0_10px_30px_-8px_rgb(37_211_102/0.6)] transition-all duration-500 ease-lujo hover:-translate-y-1 hover:pr-5"
    >
      <WhatsAppIcon />
      <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-semibold transition-[max-width] duration-500 ease-lujo group-hover:max-w-40">
        ¿Te asesoramos?
      </span>
    </a>
  );
}
