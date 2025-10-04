
  # Briefly.ai

  This is a code bundle for Briefly.ai. The original project is available at https://www.figma.com/design/KMUCIXC4rSgQN1jMhILrX6/Briefly.ai.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.
  

## Demo Mode

- Start the dev server and open `http://localhost:5173/?demo=1` **or** set `VITE_DEMO_MODE=true` in a `.env` file for the frontend.
- Press **P** during the demo to toggle presenter notes.
- Use the chat panel on the right and type the scripted prompts:
  1) `Give me a 24-hour summary.`
  2) `Where's my package from Lunar Labs?`
  3) `Any meetings this afternoon?`
  4) `What's my SF travel plan next week?`
  5) `Anything else before we wrap?`


### Live Demo Script (with hotkeys + sync)

1) Open `http://localhost:5173/?demo=1` — Login shows “Demo mode is ON”
2) **Click Sign In.** Fake sync runs for ~5–7s with a progress bar
3) On the dashboard, press **P** to reveal the *Presenter Notes* (press **P** again to hide)
4) In the right chat panel, type (in order):
   - “Give me a 24-hour summary.”
   - “Where’s my package from Lunar Labs?”
   - “Any meetings this afternoon?”
   - “What’s my SF travel plan next week?”
   - “Anything else before we wrap?”

**Hotkeys (for on-cue pop-ups):**
- Press **1** → Toast: “Package delivered!” (tracking + link)
- Press **2** → Toast: “Meeting starting in 10m” (title + time)
- Press **3** → Toast: “New itinerary available” (trip dates)

> The toasts won’t block interactions; they’re purely visual cues to sell the “live” feel.


**Note:** On the first "24-hour summary" prompt, the chat will briefly show a “Network hiccup… recovered” banner to make the demo feel real.
