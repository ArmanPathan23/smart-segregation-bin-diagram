/* ============================================================================
   Smart Segregation Bin — Local Conversational Project AI Engine (v2)
   - Zero API key · Zero server · 100% offline · Instant streaming replies
   - Real conversation memory (persisted in localStorage) + pronoun resolution
   - Multi-intent synthesis (answers compound questions in one reply)
   - Live page awareness (reads your real wiring checklist progress!)
   - Live math & calibration solver (custom dry/wet values, echo duration math)
   - English + Hinglish + typo tolerant + strict project-only scope guard
   ============================================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'ssb-ai-state-v2';

  const DEFAULT_STATE = () => ({
    history: [],           // [{ role: 'user'|'bot', html: string, text: string, actions: [] }]
    activeEntity: null,    // 'power' | 'soil' | 'servo' | 'ultra' | 'arduino' | 'breadboard' | 'code' | 'assembly' | 'viva'
    lastTopicId: null,
    lastError: null,
    userDry: null,
    userWet: null,
    userPort: 'COM4',
    userName: null
  });

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_STATE();
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_STATE(), ...parsed, history: Array.isArray(parsed.history) ? parsed.history.slice(-30) : [] };
    } catch {
      return DEFAULT_STATE();
    }
  }

  function saveState() {
    try {
      state.history = state.history.slice(-30);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  // Exact project facts dictionary (single source of truth)
  const FACTS = {
    pins: {
      TRIG: '7', ECHO: '8', SERVO: '9', SOIL_A0: 'A0',
      BAUD: '9600', CENTER: '90', WET: '150', DRY: '30',
      DIST: '15', DROP: '60', FLASH: '4976 bytes (15%)', RAM: '351 bytes (17%)'
    }
  };

  // Rich micro-detail knowledge chunks (supports deep follow-ups & multi-intent synthesis)
  const KB = [
    // --- GREETING / IDENTITY ---
    {
      id: 'greet', entity: null, intent: 'meta', weight: 0.65,
      phrases: ['hi', 'hello', 'hey', 'hii', 'helo', 'good morning', 'good evening', 'good afternoon', 'namaste', 'yo', 'hola'],
      keywords: ['hi', 'hello', 'hey', 'hlo', 'namaste', 'assistant', 'bot', 'bro'],
      short: () => `Hey${state.userName ? ' ' + escapeHtml(state.userName) : ''}! Ask me anything about the <strong>Smart Segregation Bin</strong> — what each part does, exact wiring pins, code walkthrough, calibration math, troubleshooting, or viva Q&A.`,
      detail: () => `I also remember our conversation (for example, ask <em>"What does the ultrasonic sensor do?"</em> and then follow up with <em>"where do its wires go?"</em> or <em>"my dry reading is 669 and wet is 410"</em>).`,
      actions: [{ label: 'Wiring Diagram', step: 'all' }, { label: 'Check My Progress', ask: 'How many wires are left?' }]
    },
    {
      id: 'thanks', entity: null, intent: 'meta', weight: 0.65,
      phrases: ['thank you', 'thanks', 'thx', 'dhanyavad', 'shukriya', 'awesome', 'great job', 'nice work', 'perfect'],
      keywords: ['thank', 'thanks', 'thx', 'ty', 'bye', 'goodbye'],
      short: () => `Anytime${state.userName ? ' ' + escapeHtml(state.userName) : ''}! I am right here if a pin, reading, or servo acts up while you build or present.`
    },
    {
      id: 'identity', entity: null, intent: 'meta', weight: 0.9,
      phrases: ['who are you', 'what can you do', 'how do you work', 'are you gpt', 'api key', 'which llm', 'what model', 'no api', 'your memory'],
      keywords: ['gpt', 'chatgpt', 'openai', 'api', 'key', 'llm', 'model', 'offline', 'memory', 'remember', 'ai', 'gemini'],
      short: () => `I am your <strong>Project-Only AI Engine</strong> built directly into this website — <strong>zero API key, zero server, instant offline replies</strong>.`,
      detail: () => `Here is what I do:<br>• <strong>Smart Intent Detection:</strong> knows whether you're asking <em>what a part does</em>, <em>how to wire it</em>, <em>how it works</em>, or <em>how to fix an error</em>.<br>• <strong>Conversation Memory:</strong> remembers the active component, your dry/wet readings, COM port, and chat history in your browser.<br>• <strong>Live Checklist &amp; Calculators:</strong> reads your ticked wires and solves custom calibration / echo math!<br>• <strong>Strict Scope:</strong> Smart Segregation Bin questions only, so I never hallucinate wrong pins.`
    },

    // --- OVERVIEW & WORKING ---
    {
      id: 'overview', entity: 'assembly', intent: 'role', weight: 1.0,
      phrases: ['how does it work', 'how does this project work', 'working principle', 'explain project', 'what is this project', 'about this project', 'kaam kaise karta', 'kaise kaam'],
      keywords: ['work', 'works', 'working', 'principle', 'overview', 'explain', 'project', 'segregation', 'bin', 'dustbin', 'smart', 'concept', 'sort', 'sorting', 'automatic', 'flow'],
      short: () => `<strong>Smart Segregation Bin — Full Flow:</strong><br>1. Waste is placed on the cardboard flap right over the flat <strong>silver soil moisture probe</strong>.<br>2. The <strong>HC-SR04 ultrasonic sensor</strong> detects an object within <code>15 cm</code>.<br>3. The Arduino UNO runs <strong>12 scans (~1.1 s)</strong> on <code>A0</code> and keeps the <strong>lowest (wettest)</strong> stable value.<br>4. If <code>lowestMoisture &lt; wetThreshold</code> → <strong>WET</strong>: SG90 tilts <strong>left (150°)</strong>.<br>5. Otherwise → <strong>DRY</strong>: SG90 tilts <strong>right (30°)</strong>.<br>6. Holds <code>1.5 s</code> so waste slides in, returns flat to <code>90°</code>, waits <code>1.5 s</code> cooldown.`,
      detail: () => `<strong>Total time per item:</strong> ~<code>1.08 s</code> (moisture scan) + <code>1.5 s</code> (tilt hold) + <code>1.5 s</code> (cooldown) ≈ <strong>4.1 seconds</strong> per piece of waste.`,
      actions: [{ label: 'See Assembly', href: '#assembly' }, { label: 'Explain the Code', ask: 'Explain the code line by line' }],
      followUps: ['What components do I need?', 'Explain the code line by line', 'Give me a 1-minute viva pitch']
    },
    {
      id: 'components', entity: null, intent: 'role', weight: 1.0,
      phrases: ['what components', 'parts list', 'materials needed', 'what do i need', 'items required', 'hardware used', 'bill of materials', 'kya kya chahiye'],
      keywords: ['component', 'components', 'part', 'parts', 'material', 'materials', 'list', 'need', 'hardware', 'items', 'buy', 'required', 'cost', 'budget', 'price', 'bom'],
      short: () => `<strong>Complete Parts List:</strong><br>• <strong>Arduino UNO</strong> (ATmega328P) — the brain that reads sensors &amp; decides WET vs DRY<br>• <strong>Breadboard</strong> — distributes <code>5V</code> and <code>GND</code> cleanly without soldering<br>• <strong>Jumper wires</strong> (5× M-M, 7× M-F, 2× F-F = 14 total)<br>• <strong>HC-SR04 Ultrasonic Sensor</strong> — detects when waste is placed on the flap<br>• <strong>Soil Moisture Sensor</strong> (silver probe + blue LM393 module) — detects wet vs dry waste<br>• <strong>SG90 Micro Servo (180°)</strong> — tilts the flap left (WET) or right (DRY)<br>• <strong>Build materials:</strong> cardboard box, divider wall, popsicle stick, tape/hot glue`,
      detail: () => `<strong>Wire count breakdown:</strong> Power (2 M-M) + Soil (2 F-F + 3 M-F) + Servo (3 M-M) + Ultrasonic (4 M-F) = <strong>14 wires exact</strong>.`,
      actions: [{ label: 'Open Checklist', href: '#checklist' }],
      followUps: ['Which jumper wire types are used?', 'How to build the cardboard box?']
    },

    // --- BREADBOARD & POWER ---
    {
      id: 'breadboard_role', entity: 'breadboard', intent: 'role', weight: 1.15,
      phrases: ['what does breadboard do', 'what is breadboard', 'why breadboard', 'use of breadboard', 'role of breadboard', 'purpose of breadboard', 'breadboard ka kaam'],
      keywords: ['breadboard', 'purpose', 'role', 'function', 'need', 'use'],
      short: () => `<strong>What the Breadboard does:</strong><br>The Arduino UNO only has <strong>one <code>5V</code> pin</strong>, but <strong>three parts</strong> (ultrasonic sensor, soil module, and servo) all need <code>5V</code> and <code>GND</code>.<br><br>The breadboard acts like a <strong>mini power strip</strong> — we feed Arduino <code>5V</code> into the <strong>(+) RED</strong> row and <code>GND</code> into the <strong>(−) BLUE</strong> row, then plug all 3 parts into those same shared rows with <strong>no soldering</strong>!`,
      actions: [{ label: 'Show Power Rails', step: 'power' }],
      followUps: ['How does the breadboard connect internally?', 'Where do 5V and GND go?']
    },
    {
      id: 'breadboard_basics', entity: 'breadboard', intent: 'physics', weight: 1.05,
      phrases: ['how does breadboard work', 'breadboard internal', 'split rail', 'breadboard holes', 'which row', 'breadboard kaise use'],
      keywords: ['breadboard', 'rail', 'rails', 'strip', 'strips', 'hole', 'holes', 'row', 'rows', 'column', 'internal', 'split', 'bus', 'plus', 'minus', 'red', 'blue'],
      short: () => `<strong>How your breadboard connects internally:</strong><br>• <strong>Long edge rails (<code>+</code> red and <code>−</code> blue):</strong> run <em>horizontally</em> along the entire side — every hole in <code>+</code> is joined together, and every hole in <code>−</code> is joined together.<br>• <strong>Middle holes (A–E / F–J):</strong> run <em>vertically</em> in groups of 5, separated by the center groove.<br>• For this project, we only need the <strong>bottom <code>+</code> (red)</strong> row for <code>5V/VCC</code> and <strong>bottom <code>−</code> (blue)</strong> row for <code>GND</code>.`,
      detail: () => `<strong>Watch out on full-size breadboards:</strong> some long breadboards have a tiny break in the middle of the red/blue line — plug all 4 power wires on the <strong>same half</strong> (or bridge the middle gap with 2 tiny wires) so every component actually gets power!`,
      actions: [{ label: 'Show Step 1 on Diagram', step: 'power' }]
    },
    {
      id: 'power_rails', entity: 'power', intent: 'wiring', weight: 1.05,
      phrases: ['breadboard power', '5v and gnd', 'where does 5v go', 'where does gnd go', 'why not 3.3v', 'why not vin', 'power rail', 'connect power'],
      keywords: ['power', '5v', 'gnd', 'ground', '3.3v', '3v3', 'vin', 'positive', 'negative', 'vcc', 'common', 'wire', 'connect', 'pin'],
      short: () => `<strong>Step 1 — Power the Breadboard (2× M-M wires):</strong><br>• Arduino <strong><code>5V</code></strong> → Breadboard bottom <strong><code>(+)</code> RED</strong> row<br>• Arduino <strong><code>GND</code></strong> → Breadboard bottom <strong><code>(−)</code> BLUE</strong> row`,
      detail: () => `<strong>Why strictly <code>5V</code> (not <code>3.3V</code> or <code>Vin</code>)?</strong><br>• Both <code>HC-SR04</code> and <code>SG90</code> need ~<code>5V</code> — <code>3.3V</code> makes ultrasonic fail and servo stall.<br>• <code>Vin</code> carries raw adapter voltage (e.g. 9V–12V), which can <strong>burn out</strong> your servo and sensors.<br>• All grounds MUST meet on the same <code>GND</code> rail so sensor/PWM signal voltages have a shared 0V reference.`,
      actions: [{ label: 'Highlight Power', step: 'power' }]
    },
    {
      id: 'wire_types', entity: null, intent: 'wiring', weight: 1.0,
      phrases: ['types of wires', 'which wire', 'male to male', 'male to female', 'female to female', 'jumper wire', 'kaunsa wire', 'kaunsi taar'],
      keywords: ['wire', 'wires', 'jumper', 'male', 'female', 'mm', 'mf', 'ff', 'cable', 'connector', 'taar'],
      short: () => `<strong>Exact wire types (14 wires total):</strong><br>• <strong>5× M-M (pin on both ends):</strong> 2 for Arduino <code>5V/GND</code> → breadboard, 3 for Servo plug → Arduino/breadboard.<br>• <strong>7× M-F (pin + hole):</strong> 4 for HC-SR04 pins, 3 for Soil module <code>VCC/GND/A0</code>.<br>• <strong>2× F-F (hole on both ends):</strong> silver soil probe ↔ right side of blue module.`,
      detail: () => `<em>No M-F wires?</em> You can plug male pins directly onto a breadboard row, or push a tiny M-M pin into a female header cleanly. Never twist bare wires loosely near <code>5V</code> and <code>GND</code>!`,
      actions: [{ label: 'Open Checklist', href: '#checklist' }]
    },

    // --- ARDUINO UNO HARDWARE ---
    {
      id: 'arduino_role', entity: 'arduino', intent: 'role', weight: 1.15,
      phrases: ['what does arduino do', 'what is arduino uno', 'role of arduino', 'why arduino', 'purpose of arduino', 'use of arduino', 'arduino ka kaam'],
      keywords: ['arduino', 'uno', 'brain', 'microcontroller', 'purpose', 'role', 'function'],
      short: () => `<strong>What the Arduino UNO does:</strong><br>It is the <strong>brain of the Smart Segregation Bin</strong>. In a continuous loop, it:<br>1. Triggers the ultrasonic sensor &amp; calculates distance (<code>D7</code> / <code>D8</code>).<br>2. Reads the exact moisture value (<code>0–1023</code>) from the soil sensor on <code>A0</code>.<br>3. Compares that value against your auto-calibrated threshold.<br>4. Sends a PWM angle command on <code>D9</code> telling the servo to tilt <strong>WET (150°)</strong>, <strong>DRY (30°)</strong>, or stay <strong>flat (90°)</strong>.`,
      actions: [{ label: 'Explain the Code', ask: 'Explain the code line by line' }],
      followUps: ['Arduino UNO specs & memory used', 'Why pins 7, 8, and 9?']
    },
    {
      id: 'arduino_specs', entity: 'arduino', intent: 'physics', weight: 1.0,
      phrases: ['arduino pinout', 'arduino uno specs', 'atmega328p', 'what are the leds', 'on led', 'l led', 'tx rx', 'why pin 9', 'analog vs digital', 'timer1'],
      keywords: ['arduino', 'uno', 'atmega', 'atmega328p', 'led', 'leds', 'tx', 'rx', 'pwm', 'adc', '10-bit', 'timer', 'timer1', 'specs', 'clock', '16mhz', 'flash', 'ram', 'sram'],
      short: () => `<strong>Arduino UNO Quick Facts (for this project):</strong><br>• <strong>MCU:</strong> ATmega328P @ <code>16 MHz</code>, <code>5V</code> logic<br>• <strong>Memory used:</strong> Flash <code>4976 / 32256 bytes (15%)</code> · RAM <code>351 / 2048 bytes (17%)</code><br>• <strong>Digital I/O used:</strong> <code>D7</code> (Trig OUTPUT), <code>D8</code> (Echo INPUT), <code>D9</code> (Servo PWM via Timer1)<br>• <strong>Analog Input used:</strong> <code>A0</code> (10-bit ADC: <code>0–1023</code>, ~<code>4.88 mV</code> per step)<br>• <strong>LEDs:</strong> <code>ON</code> = power ok · <code>TX/RX</code> = serial/upload activity · <code>L</code> = pin 13`,
      detail: () => `<strong>Why pins <code>7, 8, 9</code> specifically?</strong> The Arduino <code>Servo.h</code> library uses hardware <strong>Timer1</strong> (which disables <code>analogWrite</code> PWM on pins <code>9</code> &amp; <code>10</code>), so putting the Servo on <code>9</code> pairs naturally while <code>Trig (7)</code> and <code>Echo (8)</code> use plain digital I/O with zero conflict!`
    },

    // --- ULTRASONIC SENSOR (HC-SR04) ---
    {
      id: 'ultrasonic_role', entity: 'ultra', intent: 'role', weight: 1.15,
      phrases: ['what does ultrasonic do', 'what does hc-sr04 do', 'ultrasonic sensor do', 'role of ultrasonic', 'purpose of ultrasonic', 'use of ultrasonic', 'why ultrasonic', 'ultrasonic ka kaam'],
      keywords: ['ultrasonic', 'hcsr04', 'hc', 'sr04', 'sensor', 'eyes', 'purpose', 'role', 'function', 'detect', 'trigger'],
      short: () => `<strong>What the HC-SR04 Ultrasonic Sensor does:</strong><br>It acts as the bin's <strong>"eyes"</strong> — it detects <strong>when someone puts waste on top of the flap</strong>.<br>• It continuously measures the distance straight in front of it using sound waves.<br>• The moment an object lands within <strong><code>15 cm</code></strong>, it wakes up the Arduino to scan the moisture sensor and tilt the flap!<br>• Without it, the flap would keep tilting randomly even when empty.`,
      actions: [{ label: 'Show Ultrasonic Wiring', step: 'ultra' }],
      followUps: ['How does HC-SR04 measure distance?', 'Where do Trig and Echo connect?']
    },
    {
      id: 'ultrasonic_wiring', entity: 'ultra', intent: 'wiring', weight: 1.1,
      phrases: ['ultrasonic pin', 'ultrasonic wiring', 'where does trig go', 'where does echo go', 'hc-sr04 connection', 'connect ultrasonic', 'ultrasonic kaise lagaye', 'ultrasonic vcc', 'ultrasonic gnd'],
      keywords: ['ultrasonic', 'hcsr04', 'hc', 'sr04', 'trig', 'trigger', 'echo', 'eyes', 'sonar', 'wire', 'pin', 'connect', 'vcc', 'gnd'],
      short: () => `<strong>Step 4 — HC-SR04 Ultrasonic Sensor (4× M-F wires):</strong><br>Facing the front (2 silver eyes on top), pins left → right:<br>• <strong><code>VCC</code></strong> → Breadboard <strong><code>(+)</code> RED</strong> (5V)<br>• <strong><code>Trig</code></strong> → Arduino <strong><code>D7</code></strong> (green wire in diagram)<br>• <strong><code>Echo</code></strong> → Arduino <strong><code>D8</code></strong> (blue wire in diagram)<br>• <strong><code>GND</code></strong> → Breadboard <strong><code>(−)</code> BLUE</strong>`,
      detail: () => `<strong>Common mistake:</strong> Swapping <code>Trig (7)</code> and <code>Echo (8)</code> causes <code>Distance: -1 cm</code> permanently! Read the tiny white labels directly under the 4 metal pins.`,
      actions: [{ label: 'Show Ultrasonic on Diagram', step: 'ultra' }],
      followUps: ['How does HC-SR04 measure distance?', 'Why is Distance showing -1 cm?']
    },
    {
      id: 'ultrasonic_physics', entity: 'ultra', intent: 'physics', weight: 1.1,
      phrases: ['how ultrasonic works', 'how hc-sr04 works', 'speed of sound', '0.034', 'why divide by 2', '10 us', '40 khz', 'pulsein', 'beam angle', 'ultrasonic range', 'echo math'],
      keywords: ['ultrasonic', 'hcsr04', 'sound', '0.034', 'divide', '40khz', 'khz', 'pulsein', '10us', 'microseconds', 'timeout', '30000', 'formula', 'calculate', 'beam', 'physics', 'wave', 'roundtrip'],
      short: () => `<strong>How HC-SR04 calculates distance:</strong><br>1. Arduino pulls <code>Trig</code> HIGH for <strong><code>10 µs</code></strong> → fires an 8-cycle <strong><code>40 kHz</code></strong> ultrasonic burst.<br>2. Sound hits the waste and bounces back to the receiver eye.<br>3. <code>pulseIn(ECHO_PIN, HIGH, 30000)</code> times how many microseconds <code>Echo</code> stays HIGH.<br>4. Formula: <code>distance = duration × 0.034 / 2</code>`,
      detail: () => `<strong>Why <code>0.034</code> and <code>/ 2</code>?</strong><br>• Sound travels at ~<code>340 m/s = 0.034 cm/µs</code> in air.<br>• It travels <strong>to the object AND back</strong> (2× the distance), so we divide by <code>2</code>.<br>• <code>30000 µs</code> timeout caps waiting at ~<code>5 m</code> so the Arduino never hangs if no echo returns!<br>• Rated range: <strong><code>2 cm – 400 cm</code></strong> (~<code>15°</code> measuring angle).<br><em>Try asking me:</em> <code>"calculate distance for 1000 us echo"</code>!`
    },
    {
      id: 'distance_minus1', entity: 'ultra', intent: 'trouble', weight: 1.15,
      phrases: ['distance -1', 'minus 1', 'ultrasonic not detecting', 'no echo', 'change distance', 'trigger range', 'always -1'],
      keywords: ['-1', 'minus', 'timeout', 'detect', 'detecting', 'range', '15cm', 'sensitivity', 'far', 'close'],
      short: () => `<strong>Understanding <code>Distance: -1 cm</code>:</strong><br>• Our code returns <code>-1</code> whenever <code>pulseIn()</code> times out (no echo within 30 ms).<br>• <strong>Normal</strong> when nothing is in front of the sensor or it points at open sky/soft fabric that absorbs sound.<br>• <strong>Problem</strong> if it stays <code>-1</code> when your hand is <code>5–10 cm</code> straight in front! Fix: check <code>Trig → 7</code>, <code>Echo → 8</code> (not swapped), and firm <code>5V/GND</code> connections.`,
      detail: () => `<strong>To change trigger distance:</strong> edit <code>const int DETECT_DISTANCE_CM = 15;</code> (for example <code>10</code> for very close detection, or <code>20</code> for a taller popsicle stick).`,
      actions: [{ label: 'Show Ultrasonic on Diagram', step: 'ultra' }]
    },

    // --- SOIL MOISTURE SENSOR ---
    {
      id: 'soil_role', entity: 'soil', intent: 'role', weight: 1.25,
      phrases: ['what does soil sensor do', 'what does moisture sensor do', 'what the moisture sensor do', 'whats the moisture sensor do', 'moisture sensor do', 'soil sensor do', 'role of soil', 'role of moisture', 'purpose of moisture', 'purpose of soil', 'use of soil', 'use of moisture', 'why soil sensor', 'why moisture sensor', 'soil sensor ka kaam', 'moisture sensor ka kaam'],
      keywords: ['soil', 'moisture', 'sensor', 'probe', 'purpose', 'role', 'function', 'wet', 'dry'],
      short: () => `<strong>What the Soil Moisture Sensor does:</strong><br>It is the <strong>wet vs. dry detector</strong> of the Smart Segregation Bin! It checks whether the waste sitting on the flap contains water/moisture:<br>• <strong>Dry waste</strong> (paper, plastic, cardboard) blocks electricity → sends a <strong>high reading</strong> (<code>~980–1023</code>) to <code>A0</code> → Arduino tilts <strong>RIGHT (DRY)</strong>.<br>• <strong>Wet waste</strong> (cut fruit, food, damp tissue) conducts electricity across the two silver prongs → reading <strong>drops</strong> → Arduino tilts <strong>LEFT (WET)</strong>.<br><br>The Arduino takes <strong>12 scans (~1.1 s)</strong> and uses the lowest reading so even brief wet contact is caught accurately.`,
      actions: [{ label: 'Show Soil Wiring', step: 'soil' }, { label: 'How it Works (Physics)', ask: 'How does the soil moisture sensor work?' }],
      followUps: ['How does the soil moisture sensor work?', 'Where do the soil sensor wires go?']
    },
    {
      id: 'soil_wiring', entity: 'soil', intent: 'wiring', weight: 1.05,
      phrases: ['soil sensor wiring', 'soil moisture connection', 'where does a0 go', 'why leave d0 empty', 'connect probe', 'soil probe polarity', 'soil sensor kaise lagaye', 'soil vcc', 'soil gnd', 'connect soil'],
      keywords: ['soil', 'moisture', 'probe', 'fork', 'prong', 'prongs', 'a0', 'd0', 'module', 'wire', 'pin', 'connect', 'polarity', 'empty', 'vcc', 'gnd'],
      short: () => `<strong>Step 2 — Soil Moisture Sensor (2 parts):</strong><br>• <strong>Silver 2-prong fork ↔ Blue module (2× F-F wires):</strong> either order works — <strong>no polarity</strong>.<br>• <strong>4-pin side of blue module (3× M-F wires):</strong><br>&nbsp;&nbsp;– <code>VCC</code> → Breadboard <strong><code>(+)</code> RED</strong><br>&nbsp;&nbsp;– <code>GND</code> → Breadboard <strong><code>(−)</code> BLUE</strong><br>&nbsp;&nbsp;– <code>A0</code> → Arduino <strong><code>A0</code></strong><br>&nbsp;&nbsp;– <code>D0</code> → <strong>Leave EMPTY!</strong>`,
      detail: () => `<strong>Why <code>A0</code> instead of <code>D0</code>?</strong><br>• <code>D0</code> is only a crude ON/OFF switch controlled by twisting the tiny blue screw (potentiometer).<br>• <code>A0</code> gives the full <strong><code>0–1023</code> analog reading</strong>, letting the Arduino auto-calibrate to your exact room/probe and take 12-sample wet scans accurately!`,
      actions: [{ label: 'Show Soil on Diagram', step: 'soil' }],
      followUps: ['How does the soil moisture sensor work?', 'Why is it reading 668–670?']
    },
    {
      id: 'soil_physics', entity: 'soil', intent: 'physics', weight: 1.15,
      phrases: ['how soil sensor works', 'how moisture sensor works', 'resistive vs capacitive', 'corrosion', 'potentiometer', 'blue screw', 'two leds on soil', 'conductivity', 'resistance', 'gila sukha', 'blue module'],
      keywords: ['soil', 'moisture', 'lm393', 'potentiometer', 'screw', 'trimpot', 'capacitive', 'resistive', 'corrode', 'corrosion', 'rust', 'conduct', 'conductivity', 'resistance', 'divider', 'gila', 'sukha', 'pani'],
      short: () => `<strong>How the Soil Moisture Sensor detects WET vs DRY:</strong><br>• The 2 silver prongs act as an open resistor across a voltage divider.<br>• <strong>Dry air / paper / plastic:</strong> very high resistance → <code>A0</code> reads <strong>high (<code>~980–1023</code>)</strong>.<br>• <strong>Wet waste / water / tomato:</strong> ions in moisture conduct electricity → resistance drops → <code>A0</code> reads <strong>lower</strong>.`,
      detail: () => `<strong>Micro-details on the blue module:</strong><br>• Has an <strong><code>LM393</code> comparator IC</strong> and a tiny <strong>blue trimpot screw</strong> — turning that screw changes the <code>D0</code> LED trigger point, <em>it does NOT affect <code>A0</code>!</em><br>• <strong>2 LEDs:</strong> Power LED (always on when wired to 5V/GND) and Signal LED (lights when <code>D0</code> trips).<br>• <strong>Corrosion note:</strong> Resistive nickel-plated prongs slowly oxidize if left wet continuously — wipe dry after demos (or upgrade to a <strong>capacitive soil sensor v1.2</strong> for long-term outdoor bins).`
    },
    {
      id: 'moisture_stuck', entity: 'soil', intent: 'trouble', weight: 1.15,
      phrases: ['reading 668', 'reading 669', 'reading 670', 'low moisture reading', 'baseline low', 'always wet value', 'calibration', 'auto calibrate', 'moisture drop', 'wet threshold', 'threshold'],
      keywords: ['668', '669', '670', '1020', '1021', '1022', '1023', 'baseline', 'calibrate', 'calibration', 'threshold', 'drop', '60', '900', '960', 'lowestmoisture', 'scan'],
      short: () => `<strong>About Moisture Calibration &amp; Thresholds:</strong><br>• <strong>Dry air normal value:</strong> <code>~980–1023</code><br>• <strong>Startup auto-calibration:</strong> measures <code>dryBaseline</code> and sets <code>wetThreshold = dryBaseline - 60</code>.<br>• <strong>Why reading <code>~668–670</code> happens:</strong> moisture, damp cardboard, sweaty fingers, or residue bridging the prongs! Wipe the silver prongs completely dry, lift off damp cardboard, and press Reset.`,
      detail: () => `<strong>Custom tip:</strong> Tell me your actual numbers — e.g. <em>"my dry is 669 and wet is 420"</em> — and I will calculate the exact best <code>MOISTURE_DROP</code> &amp; threshold line for your code!`
    },

    // --- SERVO MOTOR (SG90) ---
    {
      id: 'servo_role', entity: 'servo', intent: 'role', weight: 1.15,
      phrases: ['what does servo do', 'what does motor do', 'servo motor do', 'role of servo', 'purpose of servo', 'use of servo', 'why servo', 'servo ka kaam', 'motor ka kaam'],
      keywords: ['servo', 'sg90', 'motor', 'purpose', 'role', 'function', 'flap', 'tilt'],
      short: () => `<strong>What the SG90 Servo Motor does:</strong><br>It is the <strong>muscle that physically sorts the waste</strong>! Mounted right behind the center of the tilting cardboard flap:<br>• <strong>Idle (flat):</strong> holds the flap level at <strong><code>90°</code></strong>.<br>• <strong>WET detected:</strong> rotates to <strong><code>150°</code></strong> (tilts left) so wet waste slides into the green WET bin.<br>• <strong>DRY detected:</strong> rotates to <strong><code>30°</code></strong> (tilts right) so dry waste slides into the blue DRY bin.<br>• After <code>1.5 s</code>, returns flat to <code>90°</code> for the next item!`,
      actions: [{ label: 'Show Servo Wiring', step: 'servo' }],
      followUps: ['Why is the servo pointing upward?', '180° vs 360° servo difference']
    },
    {
      id: 'servo_wiring', entity: 'servo', intent: 'wiring', weight: 1.1,
      phrases: ['servo wiring', 'servo pin', 'connect servo', 'orange wire', 'brown wire', 'sg90 pin', 'motor wire', 'servo kaise lagaye', 'servo red'],
      keywords: ['servo', 'sg90', 'motor', 'orange', 'yellow', 'brown', 'black', 'signal', 'pin9', 'ribbon', 'plug', 'wire', 'pin', 'connect'],
      short: () => `<strong>Step 3 — SG90 Servo Motor (3× M-M wires):</strong><br>• <strong>Red (ALWAYS middle wire):</strong> → Breadboard <strong><code>(+)</code> RED</strong> (5V)<br>• <strong>Brown / Black:</strong> → Breadboard <strong><code>(−)</code> BLUE</strong> (GND)<br>• <strong>Orange / Yellow:</strong> → Arduino digital pin <strong><code>D9</code></strong>`,
      detail: () => `<strong>Some servo brands use Black–Red–White:</strong> White = Signal (<code>D9</code>), Red = <code>5V</code>, Black = <code>GND</code>. Middle wire is always <code>+5V</code>!`,
      actions: [{ label: 'Show Servo on Diagram', step: 'servo' }],
      followUps: ['Why is my servo pointing upward?', 'Why does the servo turn only one way?']
    },
    {
      id: 'servo_physics', entity: 'servo', intent: 'physics', weight: 1.1,
      phrases: ['how servo works', 'servo pwm', '50hz', '500 2400', '360 vs 180', 'continuous servo', 'servo current', 'stall current', 'torque', 'servo specs'],
      keywords: ['servo', 'sg90', '50hz', '500', '2400', 'pulsewidth', 'continuous', '360', '180', 'stall', 'torque', 'current', 'ma', '650ma', 'gear', 'gears', 'nylon'],
      short: () => `<strong>SG90 Micro Servo Specs &amp; How It Works:</strong><br>• Controlled by a <strong><code>50 Hz</code> PWM signal</strong> (one pulse every <code>20 ms</code>) from Arduino pin <code>9</code>.<br>• Pulse width sets angle: <code>~544 µs = 0°</code> · <code>~1472 µs = 90°</code> · <code>~2400 µs = 180°</code>.<br>• Voltage: <code>4.8–6V</code> · Idle current: ~<code>10 mA</code> · Moving/stall: <strong><code>500–650 mA</code></strong>.`,
      detail: () => `<strong>180° positional vs 360° continuous SG90:</strong><br>• <strong>180° (what you need):</strong> stops accurately at <code>30°</code>, <code>90°</code>, and <code>150°</code>.<br>• <strong>360° continuous:</strong> treats <code>90°</code> as stop, <code>&gt;90°</code> as spin CW nonstop, <code>&lt;90°</code> as spin CCW nonstop — it cannot hold a flat flap position!`
    },
    {
      id: 'servo_upward', entity: 'servo', intent: 'trouble', weight: 1.15,
      phrases: ['not flat', 'pointing upward', 'servo upward', 'horn vertical', 'arm is vertical', 'center at 90', 'sidha nahi', 'seedha'],
      keywords: ['flat', 'upward', 'vertical', 'horn', 'arm', 'center', 'centered', '90', 'straight', 'position', 'screw', 'shaft', 'gear', 'teeth'],
      short: () => `<strong>Fix: Servo arm pointing upward instead of flat</strong><br>1. <strong>Keep <code>CENTER_ANGLE = 90</code></strong> in code (if you use <code>0°</code> or <code>180°</code> as center, the servo cannot tilt BOTH directions!).<br>2. Power on the Arduino so the servo parks at <code>90°</code>.<br>3. Remove the tiny center screw (if attached) and pull the <strong>white plastic horn</strong> straight off the splined shaft.<br>4. Place it <strong>horizontally flat</strong>, press it firmly back on, and tighten the screw.`,
      detail: () => `<em>Do NOT force-twist the horn while powered on!</em> That can strip the SG90's tiny nylon gears inside.`,
      actions: [{ label: 'See Assembly Layout', href: '#assembly' }]
    },
    {
      id: 'servo_one_way', entity: 'servo', intent: 'trouble', weight: 1.15,
      phrases: ['only one direction', 'same direction', 'only turns one way', 'always wet', 'always dry', 'only tilts left', 'only tilts right', 'not changing direction', 'ek hi side', 'ek taraf', 'motor nahi ghum'],
      keywords: ['direction', 'same', 'one', 'way', 'side', 'always', 'stuck', 'only', 'both', 'ek', 'taraf'],
      short: () => `<strong>Why the servo only goes in ONE direction — 4 checks:</strong><br>1. <strong>Check Serial Monitor (<code>9600</code>):</strong> is dry air reading <code>~980–1023</code>? If it reads <code>~669</code>, damp/dirty prongs make it ALWAYS choose <code>WET</code>.<br>2. <strong>Wet item sensitivity:</strong> if a damp object only drops 20–40 points, lower <code>MOISTURE_DROP</code> from <code>60</code> to <code>35</code>.<br>3. <strong>Horn position / physical block:</strong> if mounted at an end-stop or hitting cardboard, it stalls on one side.<br>4. <strong>Power brown-out:</strong> weak USB resets the UNO during movement so it repeats only the first move.`,
      detail: () => `Want a personalized fix? Reply with your dry and wet Serial Monitor numbers (e.g. <em>"dry 1020 wet 970"</em>) and I will generate your exact threshold line!`,
      actions: [{ label: 'View Code', href: '#code' }]
    },
    {
      id: 'wrong_side', entity: 'servo', intent: 'trouble', weight: 1.1,
      phrases: ['wrong side', 'wrong bin', 'wet goes to dry', 'dry goes to wet', 'swap direction', 'reverse servo', 'opposite side', 'galat side', 'ulta'],
      keywords: ['wrong', 'swap', 'reverse', 'opposite', 'flip', 'invert', 'switched', 'ulta', 'galat'],
      short: () => `<strong>Tilting into the opposite bin?</strong> Just swap the two angles at the top of the code:<br><code>const int WET_ANGLE = 30;</code><br><code>const int DRY_ANGLE = 150;</code><br>Re-upload — no rewiring needed!`,
      detail: () => `You can also tune the steepness: use <code>140 / 40</code> for a gentler tilt, or <code>160 / 20</code> if sticky wet food needs a steeper slide.`,
      actions: [{ label: 'Copy Code', href: '#code' }]
    },
    {
      id: 'servo_jitter', entity: 'servo', intent: 'trouble', weight: 1.1,
      phrases: ['servo shaking', 'servo jitter', 'arduino resetting', 'keeps restarting', 'buzzing', 'vibrating', 'hil rahi'],
      keywords: ['jitter', 'shake', 'shaking', 'vibrate', 'vibrating', 'buzz', 'buzzing', 'reset', 'resetting', 'restart', 'brownout', 'hum', 'noise'],
      short: () => `<strong>Fix servo jitter, buzzing, or Arduino resets:</strong><br>• Re-seat the servo's 3 jumper wires tightly.<br>• Check the flap isn't too heavy or jammed against the cardboard wall (causes stall current &amp; buzzing).<br>• Use a <strong>5V 2A USB wall adapter or power bank</strong> — cheap laptop USB hubs dip below 4.5V when SG90 starts moving.<br>• Optional hardware pro tip: add a <strong>470µF–1000µF electrolytic capacitor</strong> across breadboard <code>+</code> and <code>−</code> near the servo to absorb current spikes!`
    },

    // --- CODE & ARDUINO IDE ---
    {
      id: 'code_explain', entity: 'code', intent: 'code', weight: 1.05,
      phrases: ['explain the code', 'how code works', 'explain sketch', 'code logic', 'walkthrough', 'line by line', 'code samjhao', 'millis', 'why 12 samples'],
      keywords: ['code', 'sketch', 'program', 'logic', 'setup', 'loop', 'analogread', 'delay', 'millis', 'ino', 'download', 'function', 'variable', 'const', 'samples'],
      short: () => `<strong>Code Walkthrough (<code>SmartSegregationBin.ino</code>):</strong><br>• <strong>Pins:</strong> <code>TRIG_PIN=7</code>, <code>ECHO_PIN=8</code>, <code>SERVO_PIN=9</code>, <code>SOIL_PIN=A0</code><br>• <strong>Angles:</strong> <code>CENTER=90°</code>, <code>WET=150°</code>, <code>DRY=30°</code><br>• <strong><code>setup()</code>:</strong> opens Serial (<code>9600</code>), attaches servo, parks flat at <code>90°</code>, measures <code>dryBaseline</code>, sets <code>wetThreshold = dryBaseline - 60</code>.<br>• <strong><code>readMoistureStable()</code>:</strong> averages <code>6</code> ADC readings spaced <code>15 ms</code> apart (~<code>90 ms</code>) to cancel noise.<br>• <strong><code>readDistanceCM()</code>:</strong> triggers <code>10 µs</code> pulse, times echo with <code>30 ms</code> timeout, converts to cm.<br>• <strong><code>loop()</code>:</strong> prints live stats every <code>500 ms</code> using non-blocking <code>millis()</code>. When <code>0 &lt; distance &lt;= 15</code>, scans <strong>12×</strong> (~1.08 s), keeps the <strong>lowest</strong> reading, tilts 1.5 s, returns flat, waits 1.5 s cooldown.`,
      detail: () => `<strong>Why keep the <em>lowest</em> of 12 readings?</strong> A falling tomato or wet cloth might only briefly press solidly against both silver prongs as it lands — grabbing the minimum catches even quick wet contact reliably!`,
      actions: [{ label: 'Jump to Code', href: '#code' }],
      followUps: ['How do I change the tilt angle?', 'How do I change the distance range?']
    },
    {
      id: 'change_timing', entity: 'code', intent: 'code', weight: 1.0,
      phrases: ['change delay', 'hold longer', 'tilt faster', 'cooldown', 'tilt time', 'how long'],
      keywords: ['delay', 'time', 'timing', 'speed', 'faster', 'slower', 'longer', 'shorter', 'hold', 'cooldown', 'seconds', 'ms', '1500'],
      short: () => `<strong>Adjusting wait &amp; tilt timing in code:</strong><br>• First <code>delay(1500);</code> = how long the flap stays tilted so waste slides off (change to <code>2000</code> for sticky wet food, or <code>1000</code> for snappy demo).<br>• Second <code>delay(1500);</code> = cooldown before scanning the next item.<br>• Loop poll <code>delay(80);</code> = responsiveness between checks.`
    },
    {
      id: 'change_angles', entity: 'code', intent: 'code', weight: 1.0,
      phrases: ['change angle', 'change tilt', 'steeper', 'less tilt', '150', '30'],
      keywords: ['angle', 'angles', '150', '30', 'degree', 'degrees', 'steep', 'steeper', 'gentler', 'tilt'],
      short: () => `<strong>Tuning tilt angles at the top of code:</strong><br>• <code>CENTER_ANGLE = 90;</code> → <strong>keep at 90°!</strong><br>• <code>WET_ANGLE = 150;</code> → <code>60°</code> tilt left (try <code>140</code>–<code>165</code>).<br>• <code>DRY_ANGLE = 30;</code> → <code>60°</code> tilt right (try <code>15</code>–<code>40</code>).<br>Keep symmetric offsets around <code>90°</code> so both sides slide smoothly.`
    },
    {
      id: 'baud_rate', entity: 'code', intent: 'code', weight: 1.0,
      phrases: ['baud rate', 'serial monitor', 'garbage text', 'weird characters', 'library', 'servo.h', 'arduino cli', 'cli command'],
      keywords: ['baud', '9600', 'monitor', 'library', 'servo.h', 'include', 'ide', 'compile', 'verify', 'cli', 'arduino-cli', 'garbage'],
      short: () => `<strong>Arduino IDE &amp; CLI Settings:</strong><br>• <strong>Board:</strong> <code>Arduino UNO</code> (<code>arduino:avr:uno</code>)<br>• <strong>Serial Monitor baud:</strong> <code>9600</code> (if you see weird symbols like <code>⸮x</code>, baud rate doesn't match!)<br>• <strong>Library:</strong> <code>Servo.h</code> (built into Arduino IDE; install <code>Servo</code> if using <code>arduino-cli</code>).`,
      detail: () => `<strong>Quick CLI upload commands:</strong><br><code>arduino-cli compile --fqbn arduino:avr:uno SmartSegregationBin.ino</code><br><code>arduino-cli upload -p COM4 --fqbn arduino:avr:uno SmartSegregationBin.ino</code>`
    },

    // --- TROUBLESHOOTING UPLOAD / PORTS ---
    {
      id: 'upload_port', entity: 'arduino', intent: 'trouble', weight: 1.15,
      phrases: ['no upload port provided', 'port greyed out', 'port not showing', 'ch340', 'driver', 'not detected', 'failed uploading', 'port nahi aa raha'],
      keywords: ['upload', 'uploading', 'port', 'com', 'ch340', 'driver', 'greyed', 'missing', 'detected', 'recognize', 'device', 'manager'],
      short: () => `<strong>Fix: <code>Failed uploading: no upload port provided</code></strong><br>1. Confirm you're using a <strong>data USB cable</strong> (many phone/toy cables are charge-only).<br>2. Select <strong>Tools → Port → COM…</strong> in Arduino IDE.<br>3. Check <strong>Device Manager → Ports (COM &amp; LPT)</strong>. If you see <code>USB Serial</code> with a yellow icon, install the <strong>WCH CH340 driver</strong> (common on Arduino UNO clone boards) and restart the IDE.<br>4. Try unplugging the servo briefly during upload if USB disconnects.`
    },
    {
      id: 'com4_denied', entity: 'arduino', intent: 'trouble', weight: 1.15,
      phrases: ['access is denied', 'com4 busy', 'cannot open port', 'port busy', 'serial monitor open', 'upload failed com4'],
      keywords: ['denied', 'access', 'com4', 'com3', 'com5', 'busy', 'locked', 'close', 'serial'],
      short: () => `<strong>Fix: <code>cannot open port ${state.userPort}: Access is denied</code></strong><br>• Close the <strong>Serial Monitor</strong> (and Serial Plotter) tab inside Arduino IDE before clicking Upload.<br>• Only one app can hold a COM port at a time — also close PuTTY / Python scripts if open.`
    },

    // --- POWER / EXTERNAL ---
    {
      id: 'power_external', entity: 'power', intent: 'build', weight: 1.05,
      phrases: ['without laptop', 'use battery', '9v battery', 'power bank', 'external power', 'portable', 'barrel jack', 'bina laptop'],
      keywords: ['battery', '9v', 'powerbank', 'bank', 'adapter', 'charger', 'laptop', 'pc', 'portable', 'standalone', 'supply', 'barrel', 'jack'],
      short: () => `<strong>Powering without a laptop (ranked best → worst):</strong><br>1. <strong>5V Power Bank via USB cable</strong> — easiest, steady 5V, lasts hours at a science fair!<br>2. <strong>5V 2A Phone Wall Charger via USB</strong> — rock solid.<br>3. <strong>7–9V DC Adapter via black barrel jack</strong> — safe (uses onboard regulator).<br>4. <strong>Avoid tiny 9V square battery</strong> — drops below 6V quickly under SG90 servo spikes and causes resets!`
    },

    // --- ASSEMBLY / MECHANICS ---
    {
      id: 'assembly', entity: 'assembly', intent: 'build', weight: 1.05,
      phrases: ['how to build', 'cardboard box', 'mount ultrasonic', 'popsicle stick', 'glue servo', 'assembly', 'box kaise banaye', 'dimensions', 'flap size'],
      keywords: ['build', 'cardboard', 'box', 'mount', 'glue', 'tape', 'popsicle', 'stick', 'flap', 'lid', 'divider', 'assemble', 'assembly', 'slot', 'notch', 'size', 'height'],
      short: () => `<strong>Cardboard Build Steps (matching the video):</strong><br>1. Divide a rectangular box in half with a tall center wall: <strong>WET (green, left)</strong> and <strong>DRY (blue, right)</strong>.<br>2. Park servo at <code>90°</code>, attach flat horn, glue centered to the rear edge of the tilting flap (directly above the divider).<br>3. Cut a small U-shaped <strong>notch/slot</strong> at the back center so the flap tilts freely without hitting the servo or wires.<br>4. Tape the silver 2-prong soil probe <strong>flat on top</strong> in the middle of the flap.<br>5. Glue the HC-SR04 vertically on a <strong>popsicle stick</strong> behind the servo, facing forward right over the probe (~<code>8–12 cm</code> above flap).`,
      detail: () => `<strong>Pro build tips:</strong><br>• Cover the cardboard near the probe with <strong>clear cello tape or plastic sheet</strong> so wet tomato juice doesn't soak into the cardboard and lower your dry baseline!<br>• Keep the flap lightweight so the tiny SG90 lifts heavier fruit easily.`,
      actions: [{ label: 'See Front-View Layout', href: '#assembly' }]
    },

    // --- ALTERNATIVES & UPGRADES ---
    {
      id: 'ir_sensor', entity: null, intent: 'build', weight: 1.05,
      phrases: ['use ir sensor', 'instead of ultrasonic', 'proximity sensor', 'replace hc-sr04', 'ir vs ultrasonic'],
      keywords: ['ir', 'infrared', 'proximity', 'replace', 'instead', 'alternative', 'other', 'obstacle'],
      short: () => `<strong>Using an IR Obstacle Sensor instead of HC-SR04:</strong><br>Yes! Wire IR <code>VCC → (+) RED</code>, <code>GND → (−) BLUE</code>, <code>OUT → D7</code>.<br>In code, replace <code>readDistanceCM()</code> trigger with:<br><code>if (digitalRead(7) == LOW) { ... }</code><br><em>Note:</em> IR sensors struggle on dark/black objects and bright sunlight — ultrasonic HC-SR04 works better for mixed-color trash!`
    },
    {
      id: 'future_upgrade', entity: null, intent: 'viva', weight: 1.05,
      phrases: ['metal waste', 'future scope', 'upgrade', 'improvement', 'add metal', '3 bins', 'iot', 'blynk', 'esp32', 'alert', 'next version'],
      keywords: ['metal', 'inductive', 'upgrade', 'future', 'improve', 'improvement', 'improvements', 'scope', 'iot', 'esp', 'esp32', 'esp8266', 'sms', 'lcd', 'buzzer', 'led', 'third', '3rd', 'camera', 'ml'],
      short: () => `<strong>Top Future Upgrades (great for project reports &amp; judges):</strong><br>1. <strong>Metal Waste (3rd bin):</strong> add an <strong>inductive proximity sensor</strong> (detects cans, coins, foil).<br>2. <strong>IoT Bin-Full Alert:</strong> add an <strong>ESP32 / NodeMCU</strong> + ultrasonic inside the bin → sends Blynk/Telegram alert when 85% full.<br>3. <strong>LCD / LED Status:</strong> 16×2 I2C LCD + green/blue LEDs + short buzzer beep on sort.<br>4. <strong>Capacitive Soil Sensor:</strong> eliminates rust/corrosion on wet prongs.<br>5. <strong>Camera + TinyML/YOLO:</strong> classifies plastic, paper, glass, and e-waste automatically!`
    },

    // --- SCIENCE FAIR / VIVA / PRESENTATION ---
    {
      id: 'viva_qa', entity: 'viva', intent: 'viva', weight: 1.1,
      phrases: ['viva questions', 'science fair', 'judge questions', 'presentation', 'advantages', 'disadvantages', 'applications', 'real world use', 'demo script', 'pitch', 'speech', 'viva ke question'],
      keywords: ['viva', 'judge', 'judges', 'fair', 'exhibition', 'presentation', 'speech', 'pitch', 'advantage', 'advantages', 'benefit', 'benefits', 'disadvantage', 'disadvantages', 'limitation', 'limitations', 'application', 'applications', 'uses', 'school', 'college', 'report', 'conclusion'],
      short: () => `<strong>Top Science Fair / Viva Q&amp;A:</strong><br>• <strong>1-line pitch:</strong> "It is a low-cost automated Arduino dustbin that separates wet organic waste from dry recyclables in ~4 seconds with zero manual sorting."<br>• <strong>Q: Why separate wet and dry?</strong><br>&nbsp;&nbsp;A: Wet waste decomposes into compost/biogas; mixing it contaminates dry paper &amp; plastic so they cannot be recycled.<br>• <strong>Q: Why Arduino UNO?</strong><br>&nbsp;&nbsp;A: Affordable, easy to program, built-in 10-bit ADC (<code>A0</code>) + hardware PWM (<code>D9</code>) for servo.<br>• <strong>Q: Advantages?</strong> Low cost, automated, hygienic, scalable, promotes recycling.<br>• <strong>Q: Limitations?</strong> 2 waste types only; resistive probe corrodes if constantly wet; one item at a time.<br>• <strong>Q: Where is it used?</strong> Homes, schools, offices, hospitals, railway stations, smart cities.`,
      detail: () => `<strong>Demo tip for judges:</strong> Always test with a <strong>dry cardboard piece / paper ball</strong> first, then a <strong>freshly cut tomato or damp tissue</strong> — and wipe the silver probe dry between tests so the next dry demo stays ~<code>1020</code>!`
    },
    {
      id: 'safety', entity: null, intent: 'build', weight: 1.0,
      phrases: ['safety', 'short circuit', 'is it safe', 'damage arduino', 'burn', 'water damage'],
      keywords: ['safety', 'safe', 'short', 'burn', 'smoke', 'hot', 'damage', 'shock', 'water', 'precaution', 'precautions'],
      short: () => `<strong>Safety Precautions:</strong><br>• Always <strong>unplug USB</strong> before connecting or changing wires.<br>• Double-check <strong><code>(+) RED</code> never connects directly to <code>(−) BLUE</code></strong>.<br>• Use <code>5V</code> pin (not <code>Vin</code>) for sensors &amp; servo.<br>• Keep water strictly on the <strong>silver probe prongs</strong> — never let droplets reach the Arduino UNO, breadboard, or blue LM393 module.<br>• Never force-rotate the SG90 horn by hand while powered.`
    }
  ];

  // Dynamic Live Checklist Reader
  function getChecklistSummary() {
    const boxes = Array.from(document.querySelectorAll('#checklist input[type="checkbox"]'));
    if (!boxes.length) return null;
    const done = boxes.filter(b => b.checked);
    const left = boxes.filter(b => !b.checked);
    const labels = left.map(b => b.closest('label').querySelector('.wire-desc').innerText.replace(/\s+/g, ' ').trim());
    return { total: boxes.length, doneCount: done.length, leftCount: left.length, leftLabels: labels };
  }

  // Normalization + Hinglish/typo expansion
  const STOPWORDS = new Set([
    'the','is','are','am','was','were','to','of','in','on','at','for','with','and','or','a','an','my','your','our','this','that','it','its','these','those',
    'do','does','did','can','could','should','would','will','shall','please','pls','plz','me','you','i','we','they','be','been','have','has','had',
    'how','what','where','when','why','which','who','from','by','into','about','give','tell','show','want','need','get','make','put','use','using',
    'also','too','just','then','now','more','tell','explain','hai','hain','ka','ki','ke','ko','me','mein','se','kya','kaise','kahan','kyu','kyon','batao','karna','karu','mera','meri'
  ]);

  const SYNONYMS = [
    [/\bwhats\b|\bwat\b/g, 'what'],
    [/\bdose\b|\bdos\b/g, 'does'],
    [/\bd7\b/g, '7'], [/\bd8\b/g, '8'], [/\bd9\b/g, '9'],
    [/\bpin\s*7\b/g, 'trig 7'], [/\bpin\s*8\b/g, 'echo 8'], [/\bpin\s*9\b/g, 'servo 9'],
    [/\bserv\b|\bserov\b|\bsevrmo\b|\bserwo\b|\bsarvo\b/g, 'servo'],
    [/\bmotr\b|\bmotorr\b/g, 'motor'],
    [/\bultrsonic\b|\bultrasnic\b|\bultrasonc\b|\bultrsonc\b|\bultrasonik\b|\bultasonc\b/g, 'ultrasonic'],
    [/\bmoistur\b|\bmoister\b|\bmoistuer\b|\bmosture\b|\bmostur\b|\bmousture\b|\bmositure\b|\bmoistire\b|\bmoist\b/g, 'moisture'],
    [/\bsenser\b|\bsensr\b|\bsensorr\b/g, 'sensor'],
    [/\bconect\b|\bconnet\b|\bconection\b|\bconn\b/g, 'connect'],
    [/\bwriing\b|\bwirng\b|\bwiringg\b/g, 'wiring'],
    [/\bbredbord\b|\bbreadbord\b|\bbredboard\b|\bbreaboard\b/g, 'breadboard'],
    [/\barduino\b|\bardino\b|\barduno\b|\bardunio\b/g, 'arduino'],
    [/\bcalibrat\b|\bcalibrte\b|\bcaliberate\b/g, 'calibrate'],
    [/\bthrsold\b|\bthreshld\b|\bthreshhold\b/g, 'threshold'],
    [/\btriiger\b|\btrigr\b/g, 'trig'],
    [/\bechoo\b|\beco\b/g, 'echo'],
    [/\bpani\b|\bwatar\b|\bgeela\b|\bgila\b/g, 'wet'],
    [/\bsukha\b|\bsookha\b/g, 'dry'],
    [/\btaar\b/g, 'wire'],
    [/\bupar\b|\buppr\b/g, 'upward'],
    [/\bulta\b/g, 'reverse'],
    [/\bgalat\b/g, 'wrong'],
    [/\bsamjhao\b|\bsamajh\b/g, 'explain'],
    [/\bbatao\b/g, 'tell']
  ];

  function normalize(str) {
    let s = str.toLowerCase().replace(/[^a-z0-9\s\-]/g, ' ');
    for (const [re, rep] of SYNONYMS) s = s.replace(re, rep);
    return s.replace(/\s+/g, ' ').trim();
  }

  function bigrams(s) {
    const out = [];
    for (let i = 0; i < s.length - 1; i++) out.push(s.slice(i, i + 2));
    return out;
  }

  function dice(a, b) {
    if (a === b) return 1;
    if (a.length < 2 || b.length < 2) return 0;
    const ba = bigrams(a), bb = bigrams(b);
    const map = new Map();
    ba.forEach(x => map.set(x, (map.get(x) || 0) + 1));
    let overlap = 0;
    bb.forEach(x => {
      const c = map.get(x) || 0;
      if (c > 0) { overlap++; map.set(x, c - 1); }
    });
    return (2 * overlap) / (ba.length + bb.length);
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  // Memory Extractor (learns user's name, dry/wet readings, COM port!)
  function extractMemory(raw) {
    const nameMatch = raw.match(/(?:i am|i'm|im|my name is)\s+([A-Z]?[a-z]{2,18})\b/i);
    if (nameMatch && !['using','trying','having','getting','building','asking','wondering','new','stuck','tired'].includes(nameMatch[1].toLowerCase())) {
      state.userName = nameMatch[1][0].toUpperCase() + nameMatch[1].slice(1);
    }
    const dryMatch = raw.match(/\bdry(?:\s+(?:is|reading|value|air|baseline|=|:))?\s*(\d{3,4})\b/i);
    const wetMatch = raw.match(/\bwet(?:\s+(?:is|reading|value|item|=|:))?\s*(\d{2,4})\b/i);
    if (dryMatch) {
      const v = parseInt(dryMatch[1], 10);
      if (v >= 0 && v <= 1023) state.userDry = v;
    }
    if (wetMatch) {
      const v = parseInt(wetMatch[1], 10);
      if (v >= 0 && v <= 1023) state.userWet = v;
    }
    const comMatch = raw.match(/\b(COM\d{1,2})\b/i);
    if (comMatch) state.userPort = comMatch[1].toUpperCase();
    saveState();
  }

  // Special Dynamic Solvers (feels genuinely like a reasoning LLM!)
  function checkSpecialSolvers(raw, clean) {
    // 1. Live checklist query
    if (/(how many|which|remaining|left|progress|status).*(wire|wires|done|checklist)/.test(clean) || /\bmy progress\b/.test(clean)) {
      const s = getChecklistSummary();
      if (s) {
        if (s.leftCount === 0) {
          return {
            html: `<strong>All ${s.total} / ${s.total} wires are checked off!</strong> Nice work — double-check no <code>(+)</code> touches <code>(−)</code>, plug in USB, and test your ultrasonic &amp; moisture sensor!`,
            actions: [{ label: 'See Code', href: '#code' }]
          };
        }
        const preview = s.leftLabels.slice(0, 6).map(x => `• ${escapeHtml(x)}`).join('<br>');
        const more = s.leftLabels.length > 6 ? `<br><em>…and ${s.leftLabels.length - 6} more in the checklist.</em>` : '';
        return {
          html: `You have completed <strong>${s.doneCount} / ${s.total} wires</strong> (${s.leftCount} left):<br>${preview}${more}`,
          actions: [{ label: 'Open Checklist', href: '#checklist' }]
        };
      }
    }

    // 2. Live echo duration → distance calculator
    const echoCalc = raw.match(/(\d{2,5})\s*(?:us|µs|microsecond|microseconds)/i);
    if (echoCalc && /(dist|echo|calc|cm|how far|pulse)/.test(clean)) {
      const us = parseInt(echoCalc[1], 10);
      const cm = (us * 0.034 / 2).toFixed(1);
      const triggers = parseFloat(cm) > 0 && parseFloat(cm) <= 15;
      return {
        html: `<strong>Echo Duration Math:</strong><br><code>${us} µs × 0.034 ÷ 2 = ${cm} cm</code><br>${triggers ? `That is <strong>≤ 15 cm</strong>, so the Arduino <strong>WILL trigger</strong> waste sorting!` : `That is <strong>&gt; 15 cm</strong>, so the bin stays idle waiting for waste.`}`
      };
    }

    // 3. Live personalized dry/wet calibration calculator
    const gaveNumbers = /\bdry\b.*\d{3,4}|\bwet\b.*\d{2,4}/i.test(raw);
    if (gaveNumbers && (state.userDry !== null || state.userWet !== null)) {
      const dry = state.userDry !== null ? state.userDry : 1020;
      const wet = state.userWet !== null ? state.userWet : Math.max(0, dry - 120);
      if (dry <= wet) {
        return {
          html: `Hmm — I saved <strong>dry = ${dry}</strong> and <strong>wet = ${wet}</strong>, which looks flipped (normally dry is <em>higher</em> than wet on resistive probes). Double-check by wiping the prongs dry and reading Serial Monitor at <code>9600</code> baud!`
        };
      }
      const mid = Math.round((dry + wet) / 2);
      const drop = Math.max(20, Math.round((dry - wet) / 2));
      const warnLow = dry < 850 ? `<br><br><em>Heads up:</em> Your dry reading (<code>${dry}</code>) is lower than normal (~<code>980–1023</code>). Wipe &amp; dry the prongs if they're damp — otherwise remove the <code>900</code> fallback in <code>setup()</code>!` : '';
      return {
        html: `<strong>Custom Calibration Calculated (saved to memory!):</strong><br>• Dry: <code>${dry}</code> · Wet: <code>${wet}</code><br>• Best midpoint threshold: <strong><code>&lt; ${mid}</code> = WET</strong><br>• Replace in your code:<br><code>const int MOISTURE_DROP = ${drop};</code><br><code>wetThreshold = ${dry} - ${drop}; // ${mid}</code>${warnLow}`,
        actions: [{ label: 'Jump to Code', href: '#code' }]
      };
    }

    // 4. Contextual short follow-up on remembered entity ("and its gnd?", "what about wire?", "why?", "more detail")
    const isShortFollowUp = clean.split(' ').length <= 5;
    if (isShortFollowUp && state.activeEntity) {
      if (/\b(gnd|ground|negative|minus)\b/.test(clean)) {
        const gndMap = {
          ultra: 'For the <strong>HC-SR04 Ultrasonic Sensor</strong>, connect its <strong><code>GND</code></strong> pin (far right pin when eyes are on top) → Breadboard bottom <strong><code>(−) BLUE</code></strong> row using an <strong>M-F</strong> wire.',
          soil: 'For the <strong>Soil Moisture Sensor</strong>, connect the blue module <strong><code>GND</code></strong> pin → Breadboard bottom <strong><code>(−) BLUE</code></strong> row using an <strong>M-F</strong> wire. (The silver probe has no GND/VCC polarity.)',
          servo: 'For the <strong>SG90 Servo</strong>, connect the <strong>Brown / Black</strong> wire → Breadboard bottom <strong><code>(−) BLUE</code></strong> row using an <strong>M-M</strong> wire.',
          power: 'Connect Arduino <strong><code>GND</code></strong> → Breadboard bottom <strong><code>(−) BLUE</code></strong> row using an <strong>M-M</strong> wire. Everything shares this rail!'
        };
        if (gndMap[state.activeEntity]) return { html: gndMap[state.activeEntity], actions: [{ label: 'Highlight on Diagram', step: state.activeEntity }] };
      }
      if (/\b(vcc|5v|power|positive|plus|red)\b/.test(clean)) {
        const vccMap = {
          ultra: 'For the <strong>HC-SR04</strong>, connect <strong><code>VCC</code></strong> (far left pin) → Breadboard bottom <strong><code>(+) RED</code></strong> row (5V) using an <strong>M-F</strong> wire.',
          soil: 'For the <strong>Soil Moisture Sensor</strong>, connect the blue module <strong><code>VCC</code></strong> pin → Breadboard bottom <strong><code>(+) RED</code></strong> row (5V) using an <strong>M-F</strong> wire.',
          servo: 'For the <strong>SG90 Servo</strong>, connect the <strong>Red (middle)</strong> wire → Breadboard bottom <strong><code>(+) RED</code></strong> row (5V) using an <strong>M-M</strong> wire.'
        };
        if (vccMap[state.activeEntity]) return { html: vccMap[state.activeEntity], actions: [{ label: 'Highlight on Diagram', step: state.activeEntity }] };
      }
      if (/^(more|tell me more|explain more|why|detail|details|go deeper|elaborate)/.test(clean) && state.lastTopicId) {
        const prev = KB.find(e => e.id === state.lastTopicId);
        if (prev && prev.detail) return { html: prev.detail(), actions: prev.actions || [] };
      }
      if (/^what\s+(does|do)\s+(it|this|that)\s+do\b|^what\s+is\s+it\s+for\b|^its\s+(role|purpose|use|job)\b/.test(clean)) {
        const roleId = { soil: 'soil_role', ultra: 'ultrasonic_role', servo: 'servo_role', arduino: 'arduino_role', breadboard: 'breadboard_role' }[state.activeEntity];
        const entry = roleId && KB.find(e => e.id === roleId);
        if (entry) return { html: entry.short(), actions: entry.actions || [], followUps: entry.followUps || [] };
      }
      if (/\b(wire|wires|wiring|connect|pin|pins)\b/.test(clean) && /^((and|what about|where|how|its|show)\b)/.test(clean)) {
        const wireId = { soil: 'soil_wiring', ultra: 'ultrasonic_wiring', servo: 'servo_wiring', power: 'power_rails', breadboard: 'power_rails' }[state.activeEntity];
        const entry = wireId && KB.find(e => e.id === wireId);
        if (entry) return { html: entry.short(), actions: entry.actions || [], followUps: entry.followUps || [] };
      }
    }

    // 5. Recall user's remembered numbers / name
    if (/(what is|remember).*(my dry|my wet|my port|my name|my reading)/.test(clean)) {
      const parts = [];
      if (state.userName) parts.push(`Name: <strong>${escapeHtml(state.userName)}</strong>`);
      if (state.userDry !== null) parts.push(`Dry reading: <code>${state.userDry}</code>`);
      if (state.userWet !== null) parts.push(`Wet reading: <code>${state.userWet}</code>`);
      parts.push(`Port: <code>${state.userPort}</code>`);
      return {
        html: `<strong>Here is what I remember from our chat:</strong><br>• ${parts.join('<br>• ')}<br><em>(Say e.g. "my dry is 1015 and wet is 740" anytime to update!)</em>`
      };
    }

    return null;
  }

  // Intent Classifier (separates "what does it do?" from "how do I wire it?")
  function detectIntent(clean) {
    const asksWiring = /\b(wire|wires|wiring|pin|pins|pinout|connect|connection|hook|plug|where|which\s+pin|kahan|lagaye|jode|vcc|gnd|trig|echo|a0|d0|d7|d8|d9)\b/.test(clean);
    const asksRole = /\b(what\s+(does|do)|what\s+is\s+(the\s+)?(use|role|purpose|job|function)|why\s+(do\s+we|we\s+use|is\s+the|use)|for\s+what|role\s+of|purpose\s+of|use\s+of|function\s+of|kaam\s+kya|kya\s+karta|kya\s+kaam)\b/.test(clean)
      || /\bdo\b$/.test(clean);
    const asksPhysics = /\b(how\s+does|how\s+it|physics|formula|principle|mechanism|0\.034|40\s*khz|lm393|pwm|50\s*hz|potentiometer|corrosion|resistive|capacitive)\b/.test(clean);
    const asksTrouble = /\b(fix|error|problem|issue|stuck|not\s+working|only\s+one|same\s+direction|upward|jitter|denied|failed|minus|-1|668|669|670|wrong\s+side|nahi|broken)\b/.test(clean);
    return { asksWiring, asksRole, asksPhysics, asksTrouble };
  }

  // Multi-Intent Scorer + Synthesizer
  function scoreKB(clean, tokens) {
    const intent = detectIntent(clean);
    const scored = [];
    for (const entry of KB) {
      let score = 0;
      for (const p of entry.phrases) {
        const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`(^|\\s)${escaped}(\\s|$)`).test(clean)) score += 6.5;
      }
      for (const t of tokens) {
        let hit = 0;
        for (const kw of entry.keywords) {
          if (t === kw) { hit = 2.8; break; }
          if (t.length >= 4 && kw.length >= 4 && dice(t, kw) >= 0.72) {
            hit = Math.max(hit, 2.0);
          }
        }
        score += hit;
      }
      // Subtle context memory boost when query has pronouns ("it", "its", "that")
      if (state.activeEntity && entry.entity === state.activeEntity && /\b(it|its|that|this|same)\b/.test(clean)) {
        score += 1.4;
      }
      // Intent routing: prevent "what does X do?" from dumping wiring steps!
      if (score > 0) {
        if (intent.asksRole && !intent.asksWiring) {
          if (entry.intent === 'role') score += 5.5;
          else if (entry.intent === 'physics') score += 2.0;
          else if (entry.intent === 'wiring') score *= 0.35;
        }
        if (intent.asksWiring) {
          if (entry.intent === 'wiring') score += 4.5;
          else if (entry.intent === 'role' && !intent.asksRole) score *= 0.65;
        }
        if (intent.asksPhysics && !intent.asksWiring) {
          if (entry.intent === 'physics') score += 4.5;
          else if (entry.intent === 'wiring') score *= 0.55;
        }
        if (intent.asksTrouble && entry.intent === 'trouble') {
          score += 3.5;
        }
      }
      score *= (entry.weight || 1);
      if (score > 0) scored.push({ entry, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored;
  }

  function generateReply(raw) {
    extractMemory(raw);
    const clean = normalize(raw);
    if (!clean) return null;

    // Try dynamic solvers first (math, checklist, memory, follow-ups)
    const special = checkSpecialSolvers(raw, clean);
    if (special) return special;

    const tokens = clean.split(' ').filter(t => t && !STOPWORDS.has(t));
    const scored = scoreKB(clean, tokens);

    // Strict off-topic scope guard
    if (!scored.length || scored[0].score < 2.0) {
      return {
        html: `I am trained strictly on the <strong>Smart Segregation Bin (Arduino UNO)</strong> project — I cannot answer unrelated topics.<br><br>You can ask me about:<br>• Pin connections &amp; breadboard rails<br>• Sensor physics (HC-SR04 / Soil / SG90)<br>• Code walkthrough &amp; custom dry/wet calibration math<br>• Upload errors (<code>${state.userPort}</code>, CH340) &amp; servo fixes<br>• Science fair / viva presentation Q&amp;A`,
        actions: [{ label: 'Show All Wires', step: 'all' }],
        followUps: ['How does this project work?', 'Explain the code line by line', 'Give me viva questions']
      };
    }

    const top = scored[0];
    state.lastTopicId = top.entry.id;
    if (top.entry.entity) state.activeEntity = top.entry.entity;
    saveState();

    // Synthesize up to 2 intents only when user genuinely asked two DIFFERENT topics/entities!
    const wantsDetail = /\b(why|deep|detail|details|physics|formula|how does|line by line|explain)\b/.test(clean);
    const isCompound = scored.length >= 2 &&
      scored[1].score >= 5.0 &&
      scored[1].entry.id !== top.entry.id &&
      (scored[1].entry.entity !== top.entry.entity || scored[1].entry.intent !== top.entry.intent) &&
      !(top.entry.intent === 'role' && scored[1].entry.intent === 'wiring') &&
      !(top.entry.intent === 'wiring' && scored[1].entry.intent === 'role') &&
      top.entry.id !== 'greet' && top.entry.id !== 'thanks' &&
      scored[1].entry.id !== 'greet' && scored[1].entry.id !== 'thanks';

    let html = top.entry.short();
    if (wantsDetail && top.entry.detail) {
      html += `<br><br>${top.entry.detail()}`;
    } else if (isCompound) {
      html += `<br><br><hr style="border:0;border-top:1px solid var(--border);margin:8px 0">${scored[1].entry.short()}`;
    } else if (top.entry.detail && tokens.length >= 2 && Math.random() < 0.75) {
      html += `<br><br><span style="color:var(--muted);font-size:12px">${top.entry.detail()}</span>`;
    }

    const actions = [...(top.entry.actions || [])];
    if (isCompound && scored[1].entry.actions) {
      for (const a of scored[1].entry.actions) {
        if (!actions.some(x => x.label === a.label)) actions.push(a);
      }
    }

    return {
      html,
      actions: actions.slice(0, 3),
      followUps: top.entry.followUps || []
    };
  }

  // Expose helper for automated testing if run under Node
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { generateReply, normalize, state };
    return;
  }

  // =========================================================================
  // UI Binding + Streaming Typing Effect + Memory Pill
  // =========================================================================
  const chatPanel = document.getElementById('chatPanel');
  const chatFab = document.getElementById('chatFab');
  const chatMessages = document.getElementById('chatMessages');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const chatHeadSub = document.querySelector('.chat-subtitle');

  if (!chatPanel || !chatMessages) return;

  function updateMemoryBadge() {
    if (!chatHeadSub) return;
    const tags = ['Offline · Project LLM'];
    if (state.activeEntity) tags.push(`Context: ${state.activeEntity}`);
    if (state.userDry !== null) tags.push(`Dry: ${state.userDry}`);
    chatHeadSub.textContent = tags.join(' · ');
  }

  function appendActions(div, actions = [], followUps = []) {
    if (actions.length) {
      const actWrap = document.createElement('div');
      actWrap.className = 'msg-actions';
      actions.forEach(a => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'msg-act-btn';
        btn.textContent = a.label;
        btn.addEventListener('click', () => {
          if (a.ask) { ask(a.ask); return; }
          if (a.step && typeof window.setStep === 'function') {
            window.setStep(a.step);
            document.getElementById('diagram-section').scrollIntoView({ behavior: 'smooth' });
          } else if (a.href) {
            const target = document.querySelector(a.href);
            if (target) target.scrollIntoView({ behavior: 'smooth' });
          }
          if (window.innerWidth <= 480) chatPanel.classList.remove('open');
        });
        actWrap.appendChild(btn);
      });
      div.appendChild(actWrap);
    }
    if (followUps.length) {
      const fuWrap = document.createElement('div');
      fuWrap.className = 'msg-actions';
      followUps.slice(0, 2).forEach(q => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'msg-act-btn';
        btn.style.opacity = '0.85';
        btn.textContent = '↪ ' + q;
        btn.addEventListener('click', () => ask(q));
        fuWrap.appendChild(btn);
      });
      div.appendChild(fuWrap);
    }
  }

  function renderInstant(item) {
    const div = document.createElement('div');
    div.className = `msg ${item.role}`;
    if (item.role === 'user') {
      div.textContent = item.text;
    } else {
      div.innerHTML = item.html;
      appendActions(div, item.actions || [], []);
    }
    chatMessages.appendChild(div);
  }

  // Smooth HTML-safe streaming animation (feels natural like a real LLM!)
  function streamBotMessage(reply) {
    const div = document.createElement('div');
    div.className = 'msg bot';
    chatMessages.appendChild(div);

    // Split into HTML tags & plain-text word chunks so tags never break mid-stream
    const chunks = reply.html.match(/(<[^>]+>|[^\s<]+|\s+)/g) || [reply.html];
    let idx = 0;
    let built = '';

    function step() {
      // Emit 2-3 tokens per tick for snappy natural pacing
      const burst = Math.min(3, chunks.length - idx);
      for (let i = 0; i < burst; i++) {
        built += chunks[idx++];
      }
      div.innerHTML = built + (idx < chunks.length ? '<span style="opacity:0.5">▍</span>' : '');
      chatMessages.scrollTop = chatMessages.scrollHeight;
      if (idx < chunks.length) {
        setTimeout(step, 20);
      } else {
        div.innerHTML = reply.html;
        appendActions(div, reply.actions || [], reply.followUps || []);
        chatMessages.scrollTop = chatMessages.scrollHeight;
      }
    }
    step();
  }

  function addWelcome() {
    const welcome = {
      role: 'bot',
      html: `Hi! I am your <strong>Smart Segregation Bin AI</strong> — trained on every small detail of this build (wiring, pin physics, code math, troubleshooting, and viva).<br><br>I <strong>remember our chat context</strong>, check your <strong>live wiring progress</strong>, and calculate <strong>custom wet/dry thresholds</strong>. No API key needed!`,
      actions: [
        { label: 'View Diagram', step: 'all' },
        { label: 'My Progress', ask: 'How many wires are left?' }
      ]
    };
    state.history = [welcome];
    saveState();
    renderInstant(welcome);
  }

  function restoreChat() {
    chatMessages.innerHTML = '';
    if (!state.history.length) {
      addWelcome();
    } else {
      state.history.forEach(renderInstant);
    }
    updateMemoryBadge();
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function ask(q) {
    const text = q.trim();
    if (!text) return;
    const userMsg = { role: 'user', text };
    state.history.push(userMsg);
    renderInstant(userMsg);
    chatInput.value = '';
    chatMessages.scrollTop = chatMessages.scrollHeight;

    const reply = generateReply(text);
    if (!reply) return;
    state.history.push({ role: 'bot', html: reply.html, actions: reply.actions || [] });
    saveState();
    updateMemoryBadge();

    setTimeout(() => streamBotMessage(reply), 90);
  }

  function toggleChat(forceOpen) {
    const open = typeof forceOpen === 'boolean' ? forceOpen : !chatPanel.classList.contains('open');
    chatPanel.classList.toggle('open', open);
    if (open) setTimeout(() => chatInput.focus(), 60);
  }

  chatFab.addEventListener('click', () => toggleChat());
  const openNav = document.getElementById('openChatNav');
  if (openNav) openNav.addEventListener('click', () => toggleChat(true));
  document.getElementById('chatClose').addEventListener('click', () => toggleChat(false));
  document.getElementById('chatClear').addEventListener('click', () => {
    state = DEFAULT_STATE();
    saveState();
    restoreChat();
  });
  chatForm.addEventListener('submit', e => {
    e.preventDefault();
    ask(chatInput.value);
  });
  document.querySelectorAll('.chip').forEach(c => {
    c.addEventListener('click', () => ask(c.dataset.q));
  });

  restoreChat();
})();
