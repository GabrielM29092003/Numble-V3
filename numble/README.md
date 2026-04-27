# Numble 1v1

Juego estilo Wordle con números de 4 dígitos, multijugador en tiempo real.

## Cómo funciona
- Jugador 1 crea una sala y elige su número secreto de 4 dígitos
- Le manda el código o el link a su rival
- Jugador 2 se une, elige su número secreto
- Se turnan para adivinar — el primero en adivinar los 4 dígitos del rival gana

## Pistas
- 🟢 Verde = dígito correcto en posición correcta
- 🟡 Amarillo = dígito existe pero en otra posición
- ⚫ Gris = dígito no existe

---

## Opción A: Deploy en Railway (recomendado, gratis)

1. Crea cuenta en https://railway.app
2. Haz clic en "New Project" → "Deploy from GitHub repo"
   - O usa "Deploy from local" y sube esta carpeta
3. Railway detecta automáticamente Node.js
4. Listo — te da un URL como `https://numble-xxx.railway.app`

**Variables de entorno:** ninguna necesaria.

---

## Opción B: Deploy en Render (gratis)

1. Crea cuenta en https://render.com
2. New → Web Service
3. Conecta tu repo de GitHub con este código
4. Configuración:
   - Build Command: `npm install`
   - Start Command: `node server.js`
   - Environment: `Node`
5. Listo

---

## Opción C: Correr localmente

```bash
npm install
node server.js
```

Abre http://localhost:3000

Para que tu rival juegue desde su celular en la misma red WiFi,
usa tu IP local: http://192.168.x.x:3000

---

## Estructura

```
numble/
├── server.js          ← Backend Node.js + WebSockets
├── package.json
├── public/
│   └── index.html     ← Frontend completo (una sola página)
└── README.md
```
