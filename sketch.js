let sample;
let started = false;

// sensor
let accX = 0;
let accXFiltered = 0;
let prevAccX = 0;
let sensorOK = false;

// fallback
let usingFallback = false;

// energia
let energy = 0;

// parâmetros
let gain = 0.01;
let decay = 0.01;

// movimento
let motion = 0;
let motionThreshold = 0.02;

// debounce
let isMoving = false;
let targetMoving = false;
let stateTimer = 0;
let debounceTime = 150;

// pitch
let minRate = 0.3;
let maxRate = 3.0;
let smoothRate = 1.0;

// visual
let angle = 0;

let btn;

function preload() {
  sample = loadSound('balao.mp3');
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  textAlign(CENTER, CENTER);

  // 🔥 BOTÃO ESSENCIAL PARA iOS
  btn = createButton('Activate Sensor');
  btn.position(20, 20);
  btn.mousePressed(startSensors);
}

function draw() {
  background(0);

  if (!started) {
    fill(255);
    text("Activate Sensor", width/2, height/2);
    return;
  }

  // =========================
  // 🧠 DETECTA FALLBACK
  // =========================

  if (!sensorOK) {
    usingFallback = true;
  }

  // =========================
  // 🧠 FILTRO
  // =========================

  accXFiltered = lerp(accXFiltered, accX, 0.15);
  let delta = accXFiltered - prevAccX;
  prevAccX = accXFiltered;

  motion = abs(delta);

  // =========================
  // 🔁 DEBOUNCE
  // =========================

  targetMoving = motion > motionThreshold;

  if (targetMoving !== isMoving) {
    stateTimer += deltaTime;

    if (stateTimer > debounceTime) {
      isMoving = targetMoving;
      stateTimer = 0;
    }
  } else {
    stateTimer = 0;
  }

  // =========================
  // 🔋 ENERGIA
  // =========================

  if (isMoving) {
    let resistance = Math.pow(energy + 0.2, 3.5);
    energy += motion * gain / resistance;
  } else {
    energy *= 0.8;
    if (energy < 0.001) energy = 0;
  }

  energy -= decay;
  energy = constrain(energy, 0, 1);

  let norm = energy;

  // =========================
  // 🔊 SOM
  // =========================

  if (sample && sample.isLoaded()) {

    let targetVol = isMoving ? 0.4 : 0;
    sample.setVolume(targetVol, 0.1);

    if (!sample.isPlaying()) {
      sample.loop();
    }

    let curved = Math.pow(norm, 3.5);
    let targetRate = minRate * Math.pow(maxRate / minRate, curved);

    smoothRate = lerp(smoothRate, targetRate, 0.1);
    sample.rate(smoothRate);
  }

  // =========================
  // 🎨 VISUAL
  // =========================

  let cx = width / 2;
  let cy = height / 2;
  let R = min(width, height) * 0.3;

  let angularSpeed = map(motion, 0, 0.2, 0, 10, true);

  if (isMoving) {
    angle += angularSpeed * 0.02;
  }

  noFill();
  stroke(255);
  ellipse(cx, cy, R * 2);

  let x = cx + cos(angle) * R;
  let y = cy + sin(angle) * R;

  push();
  translate(x, y);
  rotate(angle * 2);

  noFill();
  stroke(255);

  beginShape();
  for (let i = 0; i < 6; i++) {
    let a = TWO_PI * i / 6;
    vertex(cos(a) * 25, sin(a) * 25);
  }
  endShape(CLOSE);

  pop();

  // =========================
  // DEBUG
  // =========================

  fill(255);
  noStroke();
  text(sensorOK ? "SENSOR" : "FALLBACK", cx, cy - 40);
  text("motion: " + nf(motion, 1, 3), cx, cy - 20);
}

// =========================
// 🔥 FUNÇÃO CRÍTICA iOS
// =========================

function startSensors() {

  userStartAudio();

  if (navigator.audioSession) {
    navigator.audioSession.type = 'playback';
  }

  // DEVICEMOTION
  if (typeof DeviceMotionEvent !== "undefined" &&
      typeof DeviceMotionEvent.requestPermission === "function") {

    DeviceMotionEvent.requestPermission()
      .then(res => {
        if (res === "granted") {
          window.addEventListener("devicemotion", motionHandler);
          sensorOK = true;
        }
      })
      .catch(console.error);

  } else {
    window.addEventListener("devicemotion", motionHandler);
    sensorOK = true;
  }

  // 🔥 DEVICE ORIENTATION (fallback essencial)
  if (typeof DeviceOrientationEvent !== "undefined" &&
      typeof DeviceOrientationEvent.requestPermission === "function") {

    DeviceOrientationEvent.requestPermission()
      .then(res => {
        if (res === "granted") {
          window.addEventListener("deviceorientation", orientationHandler);
        }
      })
      .catch(console.error);

  } else {
    window.addEventListener("deviceorientation", orientationHandler);
  }

  started = true;
  btn.remove();
}

// =========================
// SENSOR HANDLERS
// =========================

function motionHandler(e) {
  if (e.accelerationIncludingGravity && e.accelerationIncludingGravity.x != null) {
    accX = e.accelerationIncludingGravity.x;
  }
}

function orientationHandler(e) {
  if (e.beta != null) {
    accX = e.beta * 0.05;
  }
}

// =========================
// FALLBACK TOUCH
// =========================

function touchMoved() {
  if (!sensorOK) {
    accX = movedX * 0.1;
  }
}