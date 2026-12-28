// Configuración central del sitio. Los valores marcados con TODO son temporales.

export const site = {
  name: "Ébano Industries",
  description: "Muebles para tu hogar con diseño, calidad e instalación incluida.",
  // TODO: reemplazar por el número real (formato internacional sin +, ej. 573001234567)
  whatsapp: "573000000000",
  phone: "+57 300 000 0000",
  email: "contacto@ebanoindustries.com",
  schedule: "Lunes a sábado, 8:00 a. m. – 6:00 p. m.",
  // TODO: reemplazar por los perfiles reales
  social: [
    { name: "Instagram", url: "https://instagram.com/" },
    { name: "Facebook", url: "https://facebook.com/" },
    { name: "TikTok", url: "https://tiktok.com/" },
  ],
};

export const infoLinks = [
  { name: "Quiénes somos", href: "/nosotros" },
  { name: "Rastrear pedido", href: "/rastreo" },
  { name: "Envíos e instalación", href: "/envios" },
  { name: "Garantía", href: "/garantia" },
  { name: "Términos y condiciones", href: "/terminos" },
  { name: "Política de tratamiento de datos", href: "/privacidad" },
];

export function whatsappLink(message = "Hola, quiero información sobre sus muebles.") {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}
