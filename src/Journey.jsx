import { useEffect, useRef, useState } from "react";
import quartersBg from "./assets/scene-quarters.webp";
import quartersOpenBg from "./assets/scene-quarters-open.webp";
import cityBg from "./assets/scene-city.webp";
import classroomBg from "./assets/scene-classroom.webp";
import ticketImage from "./assets/vip-ticket.png";
import clawdBlankImage from "./assets/clawd-blank.png";
import pedestalImage from "./assets/pedestal.png";
import accConductor from "./assets/accessories/conductor.png";
import accCowboy from "./assets/accessories/cowboy.png";
import accDetective from "./assets/accessories/detective.png";
import accWatch from "./assets/accessories/watch.png";
import accPipe from "./assets/accessories/pipe.png";
import accRocket from "./assets/accessories/rocket.png";
import accChef from "./assets/accessories/chef.png";
import accGlasses from "./assets/accessories/glasses.png";
import accShades from "./assets/accessories/shades.png";
import equippedConductor from "./assets/accessories-equipped/conductor.png";
import equippedCowboy from "./assets/accessories-equipped/cowboy.png";
import equippedDetective from "./assets/accessories-equipped/detective.png";
import equippedPipe from "./assets/accessories-equipped/pipe.png";
import equippedChef from "./assets/accessories-equipped/chef.png";
import equippedGlasses from "./assets/accessories-equipped/glasses.png";
import equippedShades from "./assets/accessories-equipped/shades.png";
import equippedRocket from "./assets/accessories-equipped/rocket.png";
import confirmDetective from "./assets/accessories-confirm/detective.png";
import confirmCowboy from "./assets/accessories-confirm/cowboy.png";
import confirmChef from "./assets/accessories-confirm/chef.png";
import confirmRocket from "./assets/accessories-confirm/rocket.png";
import stillDetective from "./assets/accessories-still/detective.png";
import stillConductor from "./assets/accessories-still/conductor.png";
import stillChef from "./assets/accessories-still/chef.png";
import thankYouDetective from "./assets/accessories-thankyou/detective.png";
import thankYouConductor from "./assets/accessories-thankyou/conductor.png";
import { useTypewriter, DialogueBox, InputBox, ChoiceBox, YesNoBox, RainOverlay, useSpeechToText, MicButton } from "./ui";
import { logResponse } from "./sheets";

const ACCESSORY_IMAGES = {
  conductor: accConductor,
  cowboy: accCowboy,
  fedora: accDetective,
  watch: accWatch,
  pipe: accPipe,
  rocket: accRocket,
  chef: accChef,
  glasses: accGlasses,
  shades: accShades,
};

// Bespoke "equipped" illustrations for the Character Choice preview — only
// accessories with a distinct held/worn pose get one; watch keeps the plain
// icon-overlay look from BlankClawd.
const EQUIPPED_IMAGES = {
  conductor: equippedConductor,
  cowboy: equippedCowboy,
  fedora: equippedDetective,
  pipe: equippedPipe,
  chef: equippedChef,
  glasses: equippedGlasses,
  shades: equippedShades,
  rocket: equippedRocket,
};

// "I'm ready, are you?" confirm screen reuses the Character Choice screen's
// equipped art so the same avatar carries over; fedora/cowboy/chef/rocket
// get their own send-off pose instead, and watch (no equipped art at all)
// still falls back to the plain icon-overlay BlankClawd.
const CONFIRM_IMAGES = {
  ...EQUIPPED_IMAGES,
  fedora: confirmDetective,
  cowboy: confirmCowboy,
  chef: confirmChef,
  rocket: confirmRocket,
};

// City and Classroom use a calmer "still" pose rather than the Choice
// screen's action pose — only fedora/conductor/chef have a distinct one.
const STILL_IMAGES = {
  ...EQUIPPED_IMAGES,
  fedora: stillDetective,
  conductor: stillConductor,
  chef: stillChef,
};

// Thank You has its own send-off pose for fedora/conductor; everything
// else keeps the same still pose used on City/Classroom.
const THANKYOU_IMAGES = {
  ...STILL_IMAGES,
  fedora: thankYouDetective,
  conductor: thankYouConductor,
};

// How far each accessory's own art sits above the bottom edge of its source
// image, measured in px at the 190px render size the classroom uses. These
// PNGs carry wildly different amounts of invisible transparent padding below
// the actual feet, so a single fixed margin can't make every pose sit flush
// on the text box — each needs its own pull-up.
const CLASSROOM_CHAR_MARGIN = {
  conductor: -8,
  fedora: -5.5,
  chef: -3,
  cowboy: -25,
  rocket: -14.5,
  glasses: -31,
  shades: -28.5,
  pipe: -25,
  watch: -2.5,
};

const CORRECT_CODE = "1234";

// x/y/w/h are the click regions, in percent of the background image.
// fedora is corrected here — it used to sit over the train window instead of
// the hat hanging next to the conductor cap.
const HOTSPOTS = [
  { id: "watch", x: 6, y: 50, w: 7, h: 10 },
  { id: "glasses", x: 15, y: 53, w: 7, h: 8 },
  { id: "conductor", x: 31, y: 24, w: 9, h: 14 },
  { id: "fedora", x: 34.7, y: 28, w: 10.9, h: 15.6 },
  { id: "rocket", x: 69, y: 30, w: 8, h: 14 },
  { id: "pipe", x: 48, y: 52, w: 10, h: 9 },
];

const ACCESSORIES = [
  { id: "conductor", label: "Conductor Cap" },
  { id: "cowboy", label: "Cowboy Hat" },
  { id: "fedora", label: "Fedora" },
  { id: "watch", label: "Watch" },
  { id: "pipe", label: "Pipe" },
  { id: "rocket", label: "Rocket" },
  { id: "chef", label: "Chef Hat" },
  { id: "glasses", label: "Glasses" },
  { id: "shades", label: "Pixel Shades" },
];

const CLASSROOM_BEATS = [
  { type: "dialogue", text: "Let's play with tokens!" },
  { type: "dialogue", text: "If I had to split it, I'd say “su” “nshine” — tokens are just chunks of text, not whole words." },
  { type: "dialogue", text: "Good job!" },
  {
    type: "dialogue",
    text: "Here's how AI would've solved it: it breaks the word into familiar chunks it already knows, then predicts what comes next, piece by piece.",
    answer: "SU - NSHINE",
  },
  { type: "input", placeholder: "What did you learn from that?" },
  {
    type: "quiz",
    prompt: "What did you learn from that?",
    options: ["What tokens are", "How LLMs think", "All the above", "Other"],
  },
];

function AccessoryIcon({ id }) {
  const src = ACCESSORY_IMAGES[id];
  if (!src) return null;
  return <img className="acc-img" src={src} alt="" draggable={false} />;
}

function BlankClawd({ accessory, size = 180, className = "", style }) {
  return (
    <div className={`blank-clawd${className ? ` ${className}` : ""}`} style={{ width: size, ...style }}>
      <img className="bc-body-img" src={clawdBlankImage} alt="" draggable={false} />
      {accessory && (
        <div className={`char-accessory acc-${accessory}`}>
          <AccessoryIcon id={accessory} />
        </div>
      )}
    </div>
  );
}

// Shows the bespoke illustration for the chosen accessory from the given
// pose map (so the detective/cowboy/chef/astronaut/etc. looks stay
// consistent within a screen), otherwise falls back to the plain
// blank-body + icon overlay.
function AvatarDisplay({ accessory, size = 180, className = "", images = EQUIPPED_IMAGES, style }) {
  const src = images[accessory];
  if (src) {
    return (
      <img
        className={`equipped-portrait${className ? ` ${className}` : ""}`}
        src={src}
        alt=""
        draggable={false}
        style={{ width: size, ...style }}
      />
    );
  }
  return <BlankClawd accessory={accessory} size={size} className={className} style={style} />;
}

function QuartersScene({ onPick }) {
  const [introVisible, setIntroVisible] = useState(true);
  const [hintVisible, setHintVisible] = useState(true);
  const viewportRef = useRef(null);
  const layerRef = useRef(null);
  const bgRef = useRef(null);
  const panRef = useRef(0);
  const minPanRef = useRef(0);
  const dragRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setIntroVisible(false), 3800);
    return () => clearTimeout(t);
  }, []);

  const applyTransform = () => {
    if (layerRef.current) {
      layerRef.current.style.transform = `translateX(${panRef.current}px)`;
    }
  };

  // Centers the view on the middle of the room on load — dragging either
  // direction reveals the rest of the panorama.
  const centerView = () => {
    const vp = viewportRef.current;
    const bg = bgRef.current;
    if (!vp || !bg || !bg.offsetWidth) return;
    const vw = vp.clientWidth;
    const bw = bg.offsetWidth;
    minPanRef.current = Math.min(0, vw - bw);
    panRef.current = Math.min(0, Math.max(minPanRef.current, (vw - bw) / 2));
    applyTransform();
  };

  const clampPan = () => {
    const vp = viewportRef.current;
    const bg = bgRef.current;
    if (!vp || !bg || !bg.offsetWidth) return;
    minPanRef.current = Math.min(0, vp.clientWidth - bg.offsetWidth);
    panRef.current = Math.min(0, Math.max(minPanRef.current, panRef.current));
    applyTransform();
  };

  useEffect(() => {
    centerView();
    window.addEventListener("resize", clampPan);
    return () => window.removeEventListener("resize", clampPan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only claims the pointer once the drag has moved a few pixels, so a tap
  // on a hotspot still fires its click instead of being swallowed as a pan.
  const DRAG_THRESHOLD = 6;

  const onPointerDown = (e) => {
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startPan: panRef.current,
      dragging: false,
    };
  };
  const onPointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    if (!drag.dragging) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      drag.dragging = true;
      viewportRef.current.setPointerCapture(drag.pointerId);
      setHintVisible(false);
    }
    panRef.current = Math.min(0, Math.max(minPanRef.current, drag.startPan + dx));
    applyTransform();
  };
  const endDrag = () => {
    dragRef.current = null;
  };

  return (
    <section className="screen quarters-scene">
      <div
        className="quarters-viewport"
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="quarters-layer" ref={layerRef}>
          <img
            ref={bgRef}
            className="quarters-bg"
            src={quartersBg}
            alt=""
            draggable={false}
            onLoad={centerView}
          />
          {HOTSPOTS.map((h) => (
            <button
              key={h.id}
              className="hotspot"
              style={{ left: `${h.x}%`, top: `${h.y}%`, width: `${h.w}%`, height: `${h.h}%` }}
              onClick={() => onPick(h.id)}
              aria-label={h.id}
            />
          ))}
        </div>
        {hintVisible && <div className="drag-hint">&#8596; DRAG TO LOOK AROUND</div>}
      </div>
      <div className={`box dialogue-box intro-note${introVisible ? "" : " faded"}`}>
        <p>Here you can make your own Clawd avatar. Tap something in color to try it on.</p>
      </div>
    </section>
  );
}

function CharacterChoiceScene({ accessory, onPickAccessory, onContinue }) {
  const equippedSrc = EQUIPPED_IMAGES[accessory];
  return (
    <section className="screen choice-scene">
      <div className="choice-stage">
        {equippedSrc ? (
          <img className="equipped-portrait" src={equippedSrc} alt="" draggable={false} />
        ) : (
          <BlankClawd accessory={accessory} size={200} />
        )}
      </div>
      <div className="accessory-grid">
        {ACCESSORIES.map((a) => (
          <button
            key={a.id}
            className={`accessory-tile${accessory === a.id ? " selected" : ""}`}
            onClick={() => onPickAccessory(accessory === a.id ? null : a.id)}
            aria-label={a.label}
          >
            <AccessoryIcon id={a.id} />
          </button>
        ))}
      </div>
      <button className="pixel-btn continue-btn" onClick={onContinue}>
        CONTINUE
      </button>
    </section>
  );
}

function CharacterConfirmScene({ accessory, onYes, onNo }) {
  const confirmSrc = CONFIRM_IMAGES[accessory];
  return (
    <section className="screen confirm-scene">
      <div className="choice-stage">
        {confirmSrc ? (
          <img className="equipped-portrait" src={confirmSrc} alt="" draggable={false} />
        ) : (
          <BlankClawd accessory={accessory} size={200} />
        )}
      </div>
      <div className="box yesno-box">
        <p>I'm ready, are you?</p>
        <div className="yesno-buttons">
          <button className="btn-no" onClick={onNo}>NO</button>
          <button className="btn-yes" onClick={onYes}>YES</button>
        </div>
      </div>
    </section>
  );
}

function ShowTicketScene({ onCorrect }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const inputRef = useRef(null);
  const { listening, toggle, supported, error: micError } = useSpeechToText(setValue);

  const submit = () => {
    if (value.trim() === CORRECT_CODE) {
      onCorrect();
    } else {
      setError(true);
      setTimeout(() => setError(false), 1800);
    }
  };

  return (
    <section className="screen ticket-scene">
      <img className="ticket-art ticket-art-static" src={ticketImage} alt="VIP ticket" />
      <p className="ticket-prompt">Show your ticket at the door and enter the code you were given.</p>
      <div className={`box code-box${error ? " shake" : ""}`}>
        <div className="input-row">
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            value={value}
            placeholder="Enter code..."
            maxLength={8}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
          />
          <MicButton listening={listening} onClick={toggle} supported={supported} />
          <button className="pixel-btn" onClick={submit}>SUBMIT</button>
        </div>
      </div>
      {error && <p className="code-error">That's not it &mdash; try again.</p>}
      {micError && <p className="mic-error">{micError}</p>}
    </section>
  );
}

function PortalScene({ onDone }) {
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setFlash(true), 1600);
    const t2 = setTimeout(onDone, 2500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="screen portal-scene">
      <img className="portal-door-img" src={quartersOpenBg} alt="" draggable={false} />
      <div className={`portal-flash${flash ? " show" : ""}`} />
    </section>
  );
}

function CityScene({ accessory, onDone, onBack }) {
  const lines = ["Welcome to the black box.", "I'd recommend starting in Token World."];
  const [beat, setBeat] = useState(0);
  const [hintVisible, setHintVisible] = useState(true);
  const viewportRef = useRef(null);
  const layerRef = useRef(null);
  const bgRef = useRef(null);
  const panRef = useRef(0);
  const minPanRef = useRef(0);
  const dragRef = useRef(null);
  const back = beat > 0 ? () => setBeat(beat - 1) : onBack;

  const applyTransform = () => {
    if (layerRef.current) {
      layerRef.current.style.transform = `translateX(${panRef.current}px)`;
    }
  };

  // Centers the view on the middle of the city on load — dragging either
  // direction reveals the rest of the panorama, same pattern as QuartersScene.
  const centerView = () => {
    const vp = viewportRef.current;
    const bg = bgRef.current;
    if (!vp || !bg || !bg.offsetWidth) return;
    const vw = vp.clientWidth;
    const bw = bg.offsetWidth;
    minPanRef.current = Math.min(0, vw - bw);
    panRef.current = Math.min(0, Math.max(minPanRef.current, (vw - bw) / 2));
    applyTransform();
  };

  const clampPan = () => {
    const vp = viewportRef.current;
    const bg = bgRef.current;
    if (!vp || !bg || !bg.offsetWidth) return;
    minPanRef.current = Math.min(0, vp.clientWidth - bg.offsetWidth);
    panRef.current = Math.min(0, Math.max(minPanRef.current, panRef.current));
    applyTransform();
  };

  useEffect(() => {
    centerView();
    window.addEventListener("resize", clampPan);
    return () => window.removeEventListener("resize", clampPan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only claims the pointer once the drag has moved a few pixels, so a tap
  // on the dialogue box still advances instead of being swallowed as a pan.
  const DRAG_THRESHOLD = 6;

  const onPointerDown = (e) => {
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startPan: panRef.current,
      dragging: false,
    };
  };
  const onPointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    if (!drag.dragging) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      drag.dragging = true;
      viewportRef.current.setPointerCapture(drag.pointerId);
      setHintVisible(false);
    }
    panRef.current = Math.min(0, Math.max(minPanRef.current, drag.startPan + dx));
    applyTransform();
  };
  const endDrag = () => {
    dragRef.current = null;
  };

  return (
    <section className="screen city-scene">
      <div
        className="city-viewport"
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="city-layer" ref={layerRef}>
          <img
            ref={bgRef}
            className="city-bg"
            src={cityBg}
            alt=""
            draggable={false}
            onLoad={centerView}
          />
          <div className="city-char-stage">
            <AvatarDisplay accessory={accessory} size={150} images={STILL_IMAGES} />
            <img className="pedestal-img" src={pedestalImage} alt="" draggable={false} />
          </div>
        </div>
        {hintVisible && <div className="drag-hint">&#8596; DRAG TO LOOK AROUND</div>}
      </div>
      <div className="ui-layer">
        <DialogueBox
          key={beat}
          text={lines[beat]}
          onBack={back}
          onAdvance={() => (beat < lines.length - 1 ? setBeat(beat + 1) : onDone())}
        />
      </div>
    </section>
  );
}

function SwirlTransition({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1100);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <section className="screen swirl-scene">
      <RainOverlay count={90} />
    </section>
  );
}

function ClassroomScene({ accessory, onDone, onBack }) {
  const [beat, setBeat] = useState(0);
  const [otherAnswer, setOtherAnswer] = useState(false);
  const current = CLASSROOM_BEATS[beat];
  const advance = () => setBeat((b) => b + 1);
  const back = otherAnswer
    ? () => setOtherAnswer(false)
    : beat > 0
    ? () => setBeat((b) => b - 1)
    : onBack;

  let overlay = null;
  if (otherAnswer) {
    overlay = (
      <InputBox
        key="quiz-other"
        placeholder="Type your answer..."
        onSubmit={(value) => {
          logResponse("classroom_quiz_other", value);
          onDone();
        }}
      />
    );
  } else if (current.type === "dialogue") {
    overlay = <DialogueBox key={beat} text={current.text} onBack={back} onAdvance={advance} />;
  } else if (current.type === "input") {
    overlay = (
      <InputBox
        key={beat}
        placeholder={current.placeholder}
        onSubmit={(value) => {
          logResponse("classroom_learned", value);
          advance();
        }}
      />
    );
  } else if (current.type === "quiz") {
    overlay = (
      <ChoiceBox
        key={beat}
        prompt={current.prompt}
        options={current.options}
        onSubmit={(i) => {
          if (current.options[i] === "Other") {
            setOtherAnswer(true);
          } else {
            logResponse("classroom_quiz", current.options[i]);
            onDone();
          }
        }}
      />
    );
  }

  return (
    <section className="screen classroom-scene">
      <img className="classroom-bg" src={classroomBg} alt="" draggable={false} />
      {current.answer && <p className="classroom-answer">{current.answer}</p>}
      <div className="ui-layer">
        <div className="classroom-ui-stack">
          <AvatarDisplay
            accessory={accessory}
            size={190}
            className="classroom-char"
            images={STILL_IMAGES}
            style={{ marginBottom: `${CLASSROOM_CHAR_MARGIN[accessory] ?? -8}px` }}
          />
          {overlay}
        </div>
      </div>
    </section>
  );
}

function ThankYouScene({ accessory, onNextGame }) {
  const lines = ["Thanks!", "See you next time."];
  const [idx, setIdx] = useState(0);
  const [display, done, skip] = useTypewriter(lines[idx]);

  useEffect(() => {
    if (done && idx < lines.length - 1) {
      const t = setTimeout(() => setIdx(idx + 1), 1400);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, idx]);

  return (
    <section className="screen end-scene" onClick={() => !done && skip()}>
      <RainOverlay count={30} />
      <AvatarDisplay accessory={accessory} size={140} images={THANKYOU_IMAGES} />
      <p className="end-text">{display}</p>
      {done && idx === lines.length - 1 && (
        <button className="btn-start play-again-btn" onClick={onNextGame}>
          Next Game
        </button>
      )}
    </section>
  );
}

// Placeholder for the next game, not built yet — reuses City's look (same
// background + pedestal + drag-to-pan) but with a yes/no prompt; either
// answer restarts from the invite screen since there's nowhere else to
// send the player.
function NextGameScene({ accessory, onRestart }) {
  const [hintVisible, setHintVisible] = useState(true);
  const viewportRef = useRef(null);
  const layerRef = useRef(null);
  const bgRef = useRef(null);
  const panRef = useRef(0);
  const minPanRef = useRef(0);
  const dragRef = useRef(null);

  const applyTransform = () => {
    if (layerRef.current) {
      layerRef.current.style.transform = `translateX(${panRef.current}px)`;
    }
  };

  const centerView = () => {
    const vp = viewportRef.current;
    const bg = bgRef.current;
    if (!vp || !bg || !bg.offsetWidth) return;
    const vw = vp.clientWidth;
    const bw = bg.offsetWidth;
    minPanRef.current = Math.min(0, vw - bw);
    panRef.current = Math.min(0, Math.max(minPanRef.current, (vw - bw) / 2));
    applyTransform();
  };

  const clampPan = () => {
    const vp = viewportRef.current;
    const bg = bgRef.current;
    if (!vp || !bg || !bg.offsetWidth) return;
    minPanRef.current = Math.min(0, vp.clientWidth - bg.offsetWidth);
    panRef.current = Math.min(0, Math.max(minPanRef.current, panRef.current));
    applyTransform();
  };

  useEffect(() => {
    centerView();
    window.addEventListener("resize", clampPan);
    return () => window.removeEventListener("resize", clampPan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const DRAG_THRESHOLD = 6;

  const onPointerDown = (e) => {
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startPan: panRef.current,
      dragging: false,
    };
  };
  const onPointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    if (!drag.dragging) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      drag.dragging = true;
      viewportRef.current.setPointerCapture(drag.pointerId);
      setHintVisible(false);
    }
    panRef.current = Math.min(0, Math.max(minPanRef.current, drag.startPan + dx));
    applyTransform();
  };
  const endDrag = () => {
    dragRef.current = null;
  };

  return (
    <section className="screen city-scene">
      <div
        className="city-viewport"
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="city-layer" ref={layerRef}>
          <img
            ref={bgRef}
            className="city-bg"
            src={cityBg}
            alt=""
            draggable={false}
            onLoad={centerView}
          />
          <div className="city-char-stage">
            <AvatarDisplay accessory={accessory} size={150} images={STILL_IMAGES} />
            <img className="pedestal-img" src={pedestalImage} alt="" draggable={false} />
          </div>
        </div>
        {hintVisible && <div className="drag-hint">&#8596; DRAG TO LOOK AROUND</div>}
      </div>
      <div className="ui-layer">
        <YesNoBox
          text="I'd recommend going to the safety zone next"
          onYes={onRestart}
          onNo={onRestart}
        />
      </div>
    </section>
  );
}

export default function Journey({ skipCustomization, onRestart }) {
  const [stage, setStage] = useState(skipCustomization ? "ticket" : "quarters");
  const [accessory, setAccessory] = useState(null);
  const [stageHistory, setStageHistory] = useState([]);

  // Moves forward to `next`; when `backTarget` is given, remembers it as
  // where a later "back" press from `next` (or any auto-advancing scene
  // after it, like Portal/Swirl) should return to.
  const goToStage = (next, backTarget) => {
    if (backTarget !== undefined) {
      setStageHistory((h) => [...h, backTarget]);
    }
    setStage(next);
  };
  const goBackStage = () => {
    setStageHistory((h) => {
      if (h.length === 0) return h;
      setStage(h[h.length - 1]);
      return h.slice(0, -1);
    });
  };
  const backStage = stageHistory.length > 0 ? goBackStage : undefined;

  return (
    <>
      {stage === "quarters" && (
        <QuartersScene
          onPick={(id) => {
            setAccessory(id);
            goToStage("choice", "quarters");
          }}
        />
      )}
      {stage === "choice" && (
        <CharacterChoiceScene
          accessory={accessory}
          onPickAccessory={setAccessory}
          onContinue={() => setStage("confirm")}
        />
      )}
      {stage === "confirm" && (
        <CharacterConfirmScene
          accessory={accessory}
          onYes={() => goToStage("ticket", "confirm")}
          onNo={() => setStage("choice")}
        />
      )}
      {stage === "ticket" && <ShowTicketScene onCorrect={() => setStage("portal")} />}
      {stage === "portal" && <PortalScene onDone={() => goToStage("city", "ticket")} />}
      {stage === "city" && (
        <CityScene accessory={accessory} onDone={() => setStage("swirl")} onBack={backStage} />
      )}
      {stage === "swirl" && <SwirlTransition onDone={() => goToStage("classroom", "city")} />}
      {stage === "classroom" && (
        <ClassroomScene accessory={accessory} onDone={() => setStage("end")} onBack={backStage} />
      )}
      {stage === "end" && (
        <ThankYouScene accessory={accessory} onNextGame={() => setStage("nextgame")} />
      )}
      {stage === "nextgame" && <NextGameScene accessory={accessory} onRestart={onRestart} />}
    </>
  );
}
