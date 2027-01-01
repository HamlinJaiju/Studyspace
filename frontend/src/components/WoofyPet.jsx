import { useEffect, useRef, useState } from "react";
import { Heart, X } from "lucide-react";

const PET_QUIPS = [
  "Woof! You're doing great! Keep studying!",
  "Head pats received! Ask another question from the PDF!",
  "Tail wags for good exam prep!",
  "Arf! I'm right here while you revise!",
  "Woof woof! Want a quick summary from the Exam Overview tab?",
];

function WoofySvg({ mood }) {
  const isThinking = mood === "thinking";
  const isHappy = mood === "happy" || mood === "petted";

  return (
    <svg
      viewBox="0 0 120 112"
      className="h-[78px] w-[84px] select-none drop-shadow-[0_6px_12px_rgba(161,113,0,0.22)]"
      aria-hidden="true"
    >
      {/* Ground shadow */}
      <ellipse
        cx="58"
        cy="102"
        rx="30"
        ry="6"
        className="fill-accent-700/20 dark:fill-black/45"
      />

      {/* Body group */}
      <g className={mood === "petted" ? "woofy-jump" : "woofy-body"}>
        {/* Wagging tail */}
        <g className={isHappy ? "woofy-tail-fast" : "woofy-tail"}>
          <path
            d="M27 77 C14 70, 11 54, 18 49 C24 46, 26 57, 32 69 Z"
            fill="#F59E0B"
            stroke="#78350F"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="51" r="4" fill="#FFF7D6" />
        </g>

        {/* Back leg */}
        <ellipse
          cx="38"
          cy="90"
          rx="10"
          ry="8"
          fill="#E58E09"
          stroke="#78350F"
          strokeWidth="2.3"
        />

        {/* Torso */}
        <path
          d="M32 68 C31 56, 46 50, 62 51 C76 52, 83 62, 82 77 C81 91, 71 96, 56 96 C41 96, 33 88, 32 68 Z"
          fill="#FBBF24"
          stroke="#78350F"
          strokeWidth="2.5"
        />

        {/* Cream belly patch */}
        <ellipse cx="62" cy="80" rx="14" ry="12" fill="#FFF7D6" />

        {/* Front paws */}
        <path
          d="M46 88 C45 97, 46 101, 52 101 C58 101, 58 96, 57 88"
          fill="#FFF7D6"
          stroke="#78350F"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M66 88 C66 97, 67 101, 73 101 C79 101, 79 96, 77 88"
          fill="#FFF7D6"
          stroke="#78350F"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Red collar & golden bell */}
        <path
          d="M41 59 Q60 68 78 58"
          fill="none"
          stroke="#E11D48"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle
          cx="62"
          cy="66"
          r="5"
          fill="#FFD60A"
          stroke="#78350F"
          strokeWidth="2"
        />

        {/* Head group */}
        <g className={isThinking ? "woofy-head-thinking" : ""}>
          {/* Left floppy ear */}
          <path
            d="M39 27 C24 27, 17 44, 23 56 C27 63, 36 58, 39 45 Z"
            fill="#D97706"
            stroke="#78350F"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Right floppy ear */}
          <path
            d="M80 27 C95 27, 102 44, 96 56 C92 63, 83 58, 80 45 Z"
            fill="#D97706"
            stroke="#78350F"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Main head */}
          <path
            d="M35 40 C35 20, 47 13, 60 13 C73 13, 85 20, 85 40 C85 55, 74 61, 60 61 C46 61, 35 55, 35 40 Z"
            fill="#FCD34D"
            stroke="#78350F"
            strokeWidth="2.5"
          />

          {/* Forehead cream blaze */}
          <path
            d="M55 15 C58 15, 62 15, 65 15 L63 32 C61 35, 59 35, 57 32 Z"
            fill="#FFF7D6"
            opacity="0.9"
          />

          {/* Rosy cheeks */}
          <ellipse cx="44" cy="46" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.6" />
          <ellipse cx="76" cy="46" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.6" />

          {/* Eyes */}
          {isHappy ? (
            <g stroke="#292524" strokeWidth="2.8" fill="none" strokeLinecap="round">
              <path d="M44 37 Q49 31 54 37" />
              <path d="M66 37 Q71 31 76 37" />
            </g>
          ) : (
            <g className="woofy-eyes">
              <circle cx="49" cy="36" r="4.3" fill="#292524" />
              <circle cx="50.5" cy="34.5" r="1.5" fill="#FFFFFF" />
              <circle cx="71" cy="36" r="4.3" fill="#292524" />
              <circle cx="72.5" cy="34.5" r="1.5" fill="#FFFFFF" />
            </g>
          )}

          {/* Muzzle */}
          <ellipse cx="60" cy="48" rx="13" ry="9" fill="#FFF7D6" />

          {/* Nose */}
          <path
            d="M54 44 C54 41.5, 66 41.5, 66 44 C66 47, 62 49, 60 49 C58 49, 54 47, 54 44 Z"
            fill="#292524"
          />
          <ellipse cx="58" cy="43.5" rx="2" ry="1" fill="#FFFFFF" opacity="0.45" />

          {/* Smile & cute tongue */}
          {isThinking ? (
            <ellipse
              cx="60"
              cy="53"
              rx="3"
              ry="2.2"
              fill="#292524"
            />
          ) : (
            <>
              <path
                d="M54 51 Q57 54 60 50 Q63 54 66 51"
                fill="none"
                stroke="#78350F"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              {isHappy && (
                <path
                  d="M57 52 C57 58, 63 58, 63 52 Z"
                  fill="#FB7185"
                  stroke="#9F1239"
                  strokeWidth="1.2"
                />
              )}
            </>
          )}
        </g>
      </g>
    </svg>
  );
}

export default function WoofyPet({ isGenerating, isUploading, documentLoaded }) {
  const [minimized, setMinimized] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [message, setMessage] = useState("Hello! Ask us anything!");
  const [mood, setMood] = useState("happy");
  const [arrived, setArrived] = useState(false);
  const [hearts, setHearts] = useState([]);
  const [quipIndex, setQuipIndex] = useState(0);

  const prevGeneratingRef = useRef(isGenerating);
  const prevUploadingRef = useRef(isUploading);
  const petTimerRef = useRef(null);

  // Opening greeting animation as soon as the site opens
  useEffect(() => {
    const arriveTimer = setTimeout(() => {
      setArrived(true);
      setMood("idle");
    }, 1400);

    const settleTimer = setTimeout(() => {
      setMood("idle");
    }, 3400);

    return () => {
      clearTimeout(arriveTimer);
      clearTimeout(settleTimer);
    };
  }, []);

  // React to LLM generation
  useEffect(() => {
    if (isGenerating && !prevGeneratingRef.current) {
      setMood("thinking");
      setMessage("Sniffing through your PDF notes…");
      setBubbleOpen(true);
    } else if (!isGenerating && prevGeneratingRef.current) {
      setMood("happy");
      setMessage("Woof! Found it — check the cited pages!");
      setBubbleOpen(true);
      const t = setTimeout(() => setMood("idle"), 2600);
      prevGeneratingRef.current = isGenerating;
      return () => clearTimeout(t);
    }
    prevGeneratingRef.current = isGenerating;
  }, [isGenerating]);

  // React to file uploads
  useEffect(() => {
    if (isUploading && !prevUploadingRef.current) {
      setMood("thinking");
      setMessage("Fetching your new study material…");
      setBubbleOpen(true);
    } else if (!isUploading && prevUploadingRef.current) {
      setMood("happy");
      setMessage("All indexed! Hello, ask us anything!");
      setBubbleOpen(true);
      const t = setTimeout(() => setMood("idle"), 3000);
      prevUploadingRef.current = isUploading;
      return () => clearTimeout(t);
    }
    prevUploadingRef.current = isUploading;
  }, [isUploading]);

  const handlePet = () => {
    if (isGenerating || isUploading) {
      setMessage("Hold on, I'm still fetching your answer!");
      setBubbleOpen(true);
      return;
    }

    const id = `${Date.now()}-${Math.random()}`;
    setHearts((prev) => [...prev, id]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((item) => item !== id));
    }, 1100);

    setMood("petted");
    setMessage(PET_QUIPS[quipIndex % PET_QUIPS.length]);
    setQuipIndex((i) => i + 1);
    setBubbleOpen(true);

    clearTimeout(petTimerRef.current);
    petTimerRef.current = setTimeout(() => {
      setMood("idle");
    }, 1800);
  };

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => {
          setMinimized(false);
          setBubbleOpen(true);
          setMessage("Hello! Ask us anything!");
          setMood("happy");
          setTimeout(() => setMood("idle"), 2200);
        }}
        title="Call Woofy back"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-accent-400 bg-accent-300 px-3 py-1.5 text-xs font-semibold text-ink shadow-md transition-transform hover:scale-105 dark:border-accent-400/60 dark:bg-accent-400 dark:text-obsidian-950"
      >
        <span aria-hidden="true">🐾</span>
        <span>Woofy</span>
      </button>
    );
  }

  return (
    <div
      className={`fixed bottom-[102px] right-4 z-40 flex flex-col items-end sm:bottom-[104px] sm:right-6 ${
        arrived ? "" : "woofy-trot"
      }`}
    >
      {/* Speech bubble */}
      {bubbleOpen && (
        <div
          key={message}
          className="woofy-bubble relative mb-1.5 max-w-[225px] rounded-2xl border border-accent-400/80 bg-white px-3.5 py-2.5 pr-7 text-[12.5px] font-medium leading-snug text-ink shadow-lg dark:border-accent-400/50 dark:bg-obsidian-800 dark:text-gray-100"
        >
          <button
            type="button"
            onClick={() => setBubbleOpen(false)}
            aria-label="Hide Woofy message"
            className="absolute right-2 top-2 rounded-md p-0.5 text-ink-subtle hover:bg-paper-200 hover:text-ink dark:text-gray-400 dark:hover:bg-obsidian-700 dark:hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
          <p className="text-[10.5px] font-mono uppercase tracking-[0.06em] text-accent-700 dark:text-accent-300">
            Woofy
          </p>
          <p className="mt-0.5">{message}</p>
          {/* Bubble pointer */}
          <span
            aria-hidden="true"
            className="absolute -bottom-[7px] right-8 h-3 w-3 rotate-45 border-b border-r border-accent-400/80 bg-white dark:border-accent-400/50 dark:bg-obsidian-800"
          />
        </div>
      )}

      {/* Pet area + hide control */}
      <div className="relative flex items-end gap-1">
        {/* Floating hearts when petted */}
        <div className="pointer-events-none absolute -top-2 right-8 flex flex-col items-center">
          {hearts.map((id) => (
            <Heart
              key={id}
              className="woofy-heart h-4 w-4 fill-rose-500 text-rose-500"
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setMinimized(true)}
          title="Tuck Woofy away"
          className="mb-3 rounded-full border border-paper-300 bg-white/90 px-2 py-0.5 text-[10px] font-medium text-ink-subtle opacity-70 shadow-sm backdrop-blur transition-all hover:opacity-100 hover:text-ink dark:border-obsidian-700 dark:bg-obsidian-800/90 dark:text-gray-400 dark:hover:text-white"
        >
          hide
        </button>

        <button
          type="button"
          onClick={handlePet}
          title="Pet Woofy!"
          aria-label="Pet Woofy"
          className="group relative rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <div className="transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
            <WoofySvg mood={mood} />
          </div>
          {isThinkingBadge(mood) && (
            <span className="absolute -left-1 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent-400 text-[11px] font-bold text-ink shadow-sm ring-1 ring-accent-600/30">
              ?
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

function isThinkingBadge(mood) {
  return mood === "thinking";
}
