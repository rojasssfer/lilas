// Este archivo lo escribe el administrador. Conviene hacer los cambios desde ahí.
const WHATSAPP = "5491156397882";

const COLORES = {
  "Amarillo": "#f2c84b",
  "Azul": "#2b57b8",
  "Beige": "#d9c4a5",
  "Blanco": "#ffffff",
  "Bordó": "#6d1a2d",
  "Celeste": "#7fc4de",
  "Fucsia": "#e0247f",
  "Gris": "#8b8b90",
  "Gris carbón": "#4b4c52",
  "Gris claro": "#c9c4c0",
  "Hueso": "#f1e8d6",
  "Lila": "#9a86d0",
  "Marrón": "#7d604a",
  "Negro": "#1b1b1e",
  "Nude": "#d3a27f",
  "Rojo": "#c9202b",
  "Rosa": "#f2a3b3",
  "Rosa bebé": "#f7c6d0",
  "Rosa té": "#d9a5a0",
  "Terracota": "#b9694a",
  "Verde": "#2f8a55",
  "Verde agua": "#8fd3c1",
  "Verde claro": "#c5d6bf",
  "Verde oliva": "#7d8f3c",
  "Verde salvia": "#a9b48c",
  "Violeta": "#6b3fa0"
};

const PRODUCTOS = [
  {"id": 101, "nombre": "Juego Fantasía", "categoria": "Baño", "precio": 20000, "fotos": ["juego-fantasia.jpg"], "detalle": "Toallón y toalla de manos.", "colores": ["Violeta", "Beige", "Celeste"]},
  {"id": 102, "nombre": "Set de toallas 3 piezas", "categoria": "Baño", "precio": 30000, "fotos": ["set-toallas.jpg", "set-toallas-2.jpg"], "detalle": "Suaves y muy absorbentes.", "colores": ["Verde salvia", "Gris claro", "Blanco", "Gris carbón", "Violeta", "Bordó"]},
  {"id": 103, "nombre": "Toallas x3 secado rápido", "categoria": "Baño", "precio": 15000, "fotos": ["toallas-x3.jpg"], "detalle": "Toallón, toalla mediana y toalla de manos, con bolsita de tul."},
  {"id": 104, "nombre": "Toallón extra grande", "categoria": "Baño", "precio": 10000, "fotos": ["toallon-extra-grande.jpg"], "detalle": "80 x 160 cm. Secado rápido, súper suave.", "colores": ["Violeta", "Azul", "Rojo", "Verde", "Marrón"]},
  {"id": 105, "nombre": "Toallón secado rápido con funda", "categoria": "Baño", "precio": 10000, "fotos": ["toallon-secado-rapido.jpg"], "detalle": "Marcas Rossato y Blanco Oriental.", "colores": ["Azul", "Violeta", "Fucsia", "Rosa", "Rojo", "Bordó", "Verde", "Gris", "Negro"]},
  {"id": 106, "nombre": "Alfombra Shaggy", "categoria": "Baño", "precio": 6000, "fotos": ["alfombra-shaggy.jpg", "alfombra-shaggy-2.jpg"], "detalle": "40 x 60 cm, base antideslizante.", "colores": ["Gris", "Blanco", "Lila", "Marrón"]},
  {"id": 201, "nombre": "Sábana ajustable Sueño Lindo", "categoria": "Dormitorio", "precio": 8000, "fotos": ["sabana-sueno-lindo.jpg", "sabana-sueno-lindo-2.jpg", "sabana-sueno-lindo-3.jpg"], "detalle": "1 ½ plaza.", "colores": ["Beige", "Gris", "Verde claro", "Negro"]},
  {"id": 202, "nombre": "Sábana ajustable premium", "categoria": "Dormitorio", "precio": 15000, "fotos": ["sabana-premium.jpg"], "detalle": "100% algodón, elástico 360°. Consultanos la medida."},
  {"id": 301, "nombre": "Cortina corta", "categoria": "Cortinas", "precio": 8000, "fotos": ["cortina-corta.jpg", "cortina-corta-2.jpg"], "detalle": "2 paños de 1,20 x 1,20 m aprox. Lista para colgar.", "colores": ["Azul", "Rosa", "Beige", "Violeta"]},
  {"id": 302, "nombre": "Cortina larga", "categoria": "Cortinas", "precio": 10000, "fotos": ["cortina-larga.jpg", "cortina-larga-2.jpg"], "detalle": "2 paños de 1,90 x 2,30 m aprox. Lista para colgar.", "colores": ["Rojo", "Azul", "Beige", "Verde oliva", "Gris"]},
  {"id": 401, "nombre": "Delantal de cocina", "categoria": "Cocina", "precio": 5000, "fotos": ["delantal.jpg", "delantal-2.jpg"], "detalle": "Con bolsillo y botones, confección reforzada.", "colores": ["Beige", "Terracota", "Verde"]},
  {"id": 402, "nombre": "Secaplatos", "categoria": "Cocina", "precio": 5000, "fotos": ["secaplatos.jpg"], "detalle": "Toalla súper absorbente, 38 x 51 cm. Variedad de diseños."},
  {"id": 403, "nombre": "Repasador flecos", "categoria": "Cocina", "precio": 1500, "fotos": ["repasador-flecos.jpg", "repasador-flecos-2.jpg"], "detalle": "Variedad de diseños.", "promo": {"cantidad": 3, "precio": 3500}},
  {"id": 404, "nombre": "Repasador corazón", "categoria": "Cocina", "precio": 2000, "fotos": ["repasador-corazon.jpg", "repasador-corazon-2.jpg"], "detalle": "Toalla con guarda de corazones.", "promo": {"cantidad": 3, "precio": 5000}, "colores": ["Rojo", "Amarillo", "Rosa", "Verde", "Azul"]},
  {"id": 405, "nombre": "Paños reutilizables x8", "categoria": "Cocina", "precio": 10000, "fotos": ["panos-x8.jpg"], "detalle": "Multiuso, para todo tipo de superficie. Limpian sin rayar."},
  {"id": 501, "nombre": "Bombi tira ancha", "categoria": "Ropa interior", "precio": 4000, "fotos": ["bombi-tira-ancha.jpg"], "detalle": "Algodón, regulable. Talle único, hasta un 46 de pantalón.", "colores": ["Celeste", "Nude", "Rosa té", "Bordó", "Blanco", "Negro"]},
  {"id": 502, "nombre": "Bombi Regu", "categoria": "Ropa interior", "precio": 4000, "fotos": ["bombi-regu.jpg"], "detalle": "Algodón, regulable. Talle único, hasta un 46 de pantalón.", "colores": ["Celeste", "Nude", "Rosa té", "Bordó", "Blanco", "Negro"]},
  {"id": 503, "nombre": "Bombi Love", "categoria": "Ropa interior", "precio": 3000, "fotos": ["bombi-love.jpg"], "detalle": "Algodón. Hasta un 36 de pantalón.", "colores": ["Azul", "Fucsia", "Violeta", "Negro", "Gris", "Blanco", "Verde agua", "Nude", "Rojo"]},
  {"id": 504, "nombre": "Bombi Universal", "categoria": "Ropa interior", "precio": 3000, "fotos": ["bombi-universal.jpg"], "detalle": "Algodón, vedetina tiro alto.", "colores": ["Azul", "Rosa bebé", "Bordó", "Hueso", "Blanco", "Negro"]},
  {"id": 505, "nombre": "Bombi Pili", "categoria": "Ropa interior", "precio": 3000, "fotos": ["bombi-pili.jpg"], "detalle": "Algodón, vedetina tiro alto para niña. Talle único.", "colores": ["Rojo", "Nude", "Hueso", "Blanco", "Negro", "Gris"]}
];
