// Text, emoji, time and avatar helpers for Tech Faculty Work.
import { Fragment, useSyncExternalStore, type ReactNode } from "react";
import { Hash, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { rpc, type Author } from "./api";
import { EMOJI_FULL } from "./emojiFull";
import { ContactChip, CopyNumber } from "./contact";
import { openProfile } from "./ProfileCard";

// Brand: green, white and black (Slack's layout, our colours).
export const C = {
  green: "#00A86B",
  greenDark: "#008a58",
  side: "#0b1510", // sidebar / rail: near-black with a green cast
  sideHover: "#16261d",
  sideActive: "#00A86B",
  ink: "#111111",
};

// Common Slack shortcodes -> emoji. Slack reactions arrive as names ("thumbsup", "+1", "pray").
export const EMOJI: Record<string, string> = {
  "+1": "👍",
  thumbsup: "👍",
  "-1": "👎",
  thumbsdown: "👎",
  pray: "🙏",
  clap: "👏",
  raised_hands: "🙌",
  wave: "👋",
  ok_hand: "👌",
  muscle: "💪",
  point_up: "☝️",
  point_right: "👉",
  point_left: "👈",
  point_down: "👇",
  v: "✌️",
  handshake: "🤝",
  heart: "❤️",
  hearts: "♥️",
  green_heart: "💚",
  blue_heart: "💙",
  yellow_heart: "💛",
  purple_heart: "💜",
  black_heart: "🖤",
  white_heart: "🤍",
  heart_eyes: "😍",
  smile: "😄",
  smiley: "😃",
  grinning: "😀",
  grin: "😁",
  joy: "😂",
  rolling_on_the_floor_laughing: "🤣",
  laughing: "😆",
  sweat_smile: "😅",
  wink: "😉",
  blush: "😊",
  slightly_smiling_face: "🙂",
  upside_down_face: "🙃",
  relaxed: "☺️",
  star_struck: "🤩",
  sunglasses: "😎",
  thinking_face: "🤔",
  thinking: "🤔",
  neutral_face: "😐",
  expressionless: "😑",
  unamused: "😒",
  roll_eyes: "🙄",
  face_with_rolling_eyes: "🙄",
  grimacing: "😬",
  relieved: "😌",
  pensive: "😔",
  sleepy: "😪",
  sleeping: "😴",
  mask: "😷",
  nerd_face: "🤓",
  confused: "😕",
  worried: "😟",
  slightly_frowning_face: "🙁",
  open_mouth: "😮",
  astonished: "😲",
  flushed: "😳",
  pleading_face: "🥺",
  cry: "😢",
  sob: "😭",
  scream: "😱",
  angry: "😠",
  rage: "😡",
  smiling_face_with_3_hearts: "🥰",
  kissing_heart: "😘",
  hugging_face: "🤗",
  hugs: "🤗",
  shushing_face: "🤫",
  face_with_hand_over_mouth: "🤭",
  partying_face: "🥳",
  saluting_face: "🫡",
  melting_face: "🫠",
  eyes: "👀",
  fire: "🔥",
  tada: "🎉",
  confetti_ball: "🎊",
  sparkles: "✨",
  star: "⭐",
  star2: "🌟",
  boom: "💥",
  zap: "⚡",
  rocket: "🚀",
  "100": "💯",
  white_check_mark: "✅",
  heavy_check_mark: "✔️",
  ballot_box_with_check: "☑️",
  x: "❌",
  negative_squared_cross_mark: "❎",
  warning: "⚠️",
  exclamation: "❗",
  question: "❓",
  bulb: "💡",
  memo: "📝",
  pencil: "📝",
  pencil2: "✏️",
  pushpin: "📌",
  round_pushpin: "📍",
  paperclip: "📎",
  link: "🔗",
  calendar: "📆",
  date: "📅",
  clock: "🕐",
  hourglass: "⌛",
  alarm_clock: "⏰",
  moneybag: "💰",
  money_with_wings: "💸",
  dollar: "💵",
  chart_with_upwards_trend: "📈",
  trophy: "🏆",
  medal: "🏅",
  first_place_medal: "🥇",
  gift: "🎁",
  balloon: "🎈",
  computer: "💻",
  iphone: "📱",
  phone: "☎️",
  email: "📧",
  envelope: "✉️",
  inbox_tray: "📥",
  mega: "📣",
  loudspeaker: "📢",
  bell: "🔔",
  speech_balloon: "💬",
  lock: "🔒",
  key: "🔑",
  hammer: "🔨",
  wrench: "🔧",
  gear: "⚙️",
  books: "📚",
  book: "📖",
  mortar_board: "🎓",
  school: "🏫",
  briefcase: "💼",
  coffee: "☕",
  pizza: "🍕",
  cake: "🍰",
  birthday: "🎂",
  beers: "🍻",
  sun: "☀️",
  sunny: "☀️",
  rainbow: "🌈",
  seedling: "🌱",
  herb: "🌿",
  rose: "🌹",
  sunflower: "🌻",
  earth_africa: "🌍",
  flag_ng: "🇳🇬",
  ng: "🇳🇬",
  red_circle: "🔴",
  large_green_circle: "🟢",
  green_circle: "🟢",
  large_blue_circle: "🔵",
  white_circle: "⚪",
  black_circle: "⚫",
  arrow_right: "➡️",
  arrow_left: "⬅️",
  arrow_up: "⬆️",
  arrow_down: "⬇️",
  heavy_plus_sign: "➕",
  repeat: "🔁",
  recycle: "♻️",
  see_no_evil: "🙈",
  hear_no_evil: "🙉",
  speak_no_evil: "🙊",
  skull: "💀",
  ghost: "👻",
  robot_face: "🤖",
  alien: "👽",
  poop: "💩",
  dart: "🎯",
  art: "🎨",
  camera: "📷",
  movie_camera: "🎥",
  video_camera: "📹",
  headphones: "🎧",
  microphone: "🎤",
  musical_note: "🎵",
  game_die: "🎲",
  soccer: "⚽",
  crown: "👑",
  gem: "💎",
  ring: "💍",
  lipstick: "💄",
  man_dancing: "🕺",
  dancer: "💃",
  runner: "🏃",
  writing_hand: "✍️",
  nail_care: "💅",
  selfie: "🤳",
  brain: "🧠",
  baby: "👶",
  boy: "👦",
  girl: "👧",
  man: "👨",
  woman: "👩",
  older_man: "👴",
  older_woman: "👵",
  family: "👪",
  people_holding_hands: "🧑‍🤝‍🧑",
  heavy_heart_exclamation_mark_ornament: "❣️",
  broken_heart: "💔",
  two_hearts: "💕",
  sparkling_heart: "💖",
  white_flag: "🏳️",
  checkered_flag: "🏁",
  triangular_flag_on_post: "🚩",
  no_entry: "⛔",
  no_entry_sign: "🚫",
  hourglass_flowing_sand: "⏳",
  stopwatch: "⏱️",
  spiral_calendar_pad: "🗓️",
  clipboard: "📋",
  file_folder: "📁",
  open_file_folder: "📂",
  page_facing_up: "📄",
  bookmark: "🔖",
  label: "🏷️",
  mag: "🔍",
  mag_right: "🔎",
  heavy_dollar_sign: "💲",
  credit_card: "💳",
  bank: "🏦",
  house: "🏠",
  office: "🏢",
  car: "🚗",
  airplane: "✈️",
  globe_with_meridians: "🌐",
  satellite: "📡",
  battery: "🔋",
  electric_plug: "🔌",
  bulb_on: "💡",
  candle: "🕯️",
  smirk: "😏",
  yum: "😋",
  stuck_out_tongue: "😛",
  stuck_out_tongue_winking_eye: "😜",
  zany_face: "🤪",
  money_mouth_face: "🤑",
  cowboy_hat_face: "🤠",
  innocent: "😇",
  disappointed: "😞",
  tired_face: "😫",
  weary: "😩",
  triumph: "😤",
  exploding_head: "🤯",
  face_palm: "🤦",
  facepalm: "🤦",
  shrug: "🤷",
  raising_hand: "🙋",
  bow: "🙇",
  ok_woman: "🙆",
  no_good: "🙅",
  information_desk_person: "💁",
  white_heart_suit: "♡",
  hash: "#️⃣",
  one: "1️⃣",
  two: "2️⃣",
  three: "3️⃣",
  four: "4️⃣",
  five: "5️⃣",
};

/** Picker set, in Slack's "frequently used" spirit. */
export const QUICK_REACTIONS = ["👍", "❤️", "😂", "🙌", "🔥", "✅", "👀", "🙏"];
export const PICKER: { name: string; emoji: string }[] = Object.entries(EMOJI)
  .filter(([k], i, all) => all.findIndex(([, v]) => v === EMOJI[k]) === i)
  .map(([name, emoji]) => ({ name, emoji }));

/** Our short list first, then every Slack/GitHub shortcode. */
export const emojiChar = (name: string): string | undefined => {
  // Slack writes skin tones as a suffix: ":wave::skin-tone-3:" -> 👋🏼 (tones 2-6 = 🏻..🏿).
  const tone = name.match(/^(?:(.*?)::?)?skin-tone-([2-6])$/);
  if (tone) {
    const mod = String.fromCodePoint(0x1f3fb + Number(tone[2]) - 2);
    if (!tone[1]) return mod;
    const base = EMOJI[tone[1]] ?? EMOJI_FULL[tone[1]];
    return base ? base.replace(/\ufe0f$/, "") + mod : undefined;
  }
  return EMOJI[name] ?? EMOJI_FULL[name];
};

export const emojiFor = (name: string) => {
  const e = emojiChar(name);
  if (e) return e;
  const base = name.replace(/::skin-tone-\d/, "");
  return emojiChar(base) ?? `:${base}:`;
};

// ---- time --------------------------------------------------------------------------------------

// 12-hour clock by default (9:36 PM); Preferences can switch to 24-hour. Saved per device.
export type Clock = "12" | "24";
const CLOCK_KEY = "tfwork.clock";
const clockSubs = new Set<() => void>();
export function getClock(): Clock {
  try {
    return localStorage.getItem(CLOCK_KEY) === "24" ? "24" : "12";
  } catch {
    return "12";
  }
}
export function setClock(c: Clock) {
  try {
    localStorage.setItem(CLOCK_KEY, c);
  } catch {
    /* private mode: keep the default */
  }
  clockSubs.forEach((f) => f());
}
export function useClock(): Clock {
  return useSyncExternalStore(
    (f) => {
      clockSubs.add(f);
      return () => clockSubs.delete(f);
    },
    getClock,
    () => "12",
  );
}
/** Spread into toLocale*String options so every time follows the clock preference. */
export const hourOpts = () => ({ hour12: getClock() === "12" });

export const time = (iso: string) =>
  new Date(iso).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    ...hourOpts(),
  });

export function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  const sameYear = d.getFullYear() === today.getFullYear();
  return d.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export function shortAgo(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60_000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return time(iso);
  const days = Math.floor(mins / 1440);
  if (days < 7) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

// ---- Slack mrkdwn ------------------------------------------------------------------------------

const URL_RE = /(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])/g;

const bareUrl = (u: string) =>
  u
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "")
    .toLowerCase();

/**
 * Slack links copied from Slack arrive as "techfaculty.ng/x (http://techfaculty.ng/x)". When the
 * label is just the address, keep one link, shown the way Slack shows it. Returns the new text and
 * the addresses to show without "https://".
 */
const collapseSlackLinks = (text: string) => {
  const short = new Set<string>();
  const out = text.replace(
    /(^|[\s(])([^\s()]+) \((https?:\/\/[^\s()]+)\)/g,
    (s, pre: string, label: string, url: string) => {
      if (bareUrl(label) !== bareUrl(url)) return s;
      short.add(url);
      return pre + url;
    },
  );
  return { text: out, short };
};

/** A raw "<@tfw:user id>" mention (website posts before the 6 Dec fix) shows as "@Name". */
function TfwMention({ id }: { id: string }) {
  const { data } = useQuery({
    queryKey: ["work", "name", id],
    staleTime: 60 * 60 * 1000,
    queryFn: async () => {
      try {
        return (await rpc<string>("app_work_member_name", { p_user: id })) || "Member";
      } catch {
        return "Member";
      }
    },
  });
  return <MentionChip text={`@${data ?? "Member"}`} who={{ user_id: id }} />;
}

const CHIP = "rounded bg-[#00A86B]/15 px-0.5 font-medium text-[#007a4d]";

/** "@Name" in a message. Tapping it opens that person's profile card, as tapping a name or photo does. */
function MentionChip({ text, who }: { text: string; who?: { user_id: string } }) {
  const name = text.slice(1).replace(/[.,!?;:]+$/, "");
  if (/^(channel|here|everyone)$/i.test(name)) return <span className={CHIP}>{text}</span>;
  const open = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (who) {
      openProfile(who);
      return;
    }
    try {
      const rows = await rpc<{ user_id: string | null; slack_user_id: string | null; name: string }[]>(
        "app_work_people",
        { p_query: name, p_limit: 10 },
      );
      const key = name.toLowerCase();
      const hit = rows.find((r) => r.name?.toLowerCase() === key) ?? (rows.length === 1 ? rows[0] : undefined);
      if (hit && (hit.user_id || hit.slack_user_id))
        openProfile({ user_id: hit.user_id, slack_user_id: hit.slack_user_id });
    } catch {
      /* no card if the lookup fails */
    }
  };
  return (
    <button type="button" onClick={open} className={cn(CHIP, "cursor-pointer hover:underline")}>
      {text}
    </button>
  );
}

function inline(raw: string, key: string, mentionNames: string[]): ReactNode[] {
  // Slack's <tel:...|label> and <mailto:...|label> (older copies kept them raw) show as their label.
  const { text, short } = collapseSlackLinks(
    raw.replace(/<(?:tel|mailto):[^|>]+\|([^>]+)>/g, "$1"),
  );
  // Tokenise: `code`, *bold*, _italic_, ~strike~, :emoji:, @mention, URLs.
  // @mentions take up to three capitalised words and any letters (5 Dec audit: "@Tech Faculty NG" lit up
  // only "@Tech Faculty", and "@Mr. Autômator." broke at the ô).
  const out: ReactNode[] = [];
  const re =
    /(`[^`\n]+`)|(\*[^*\n]+\*)|(\b_[^_\n]+_\b)|(~[^~\n]+~)|(:[a-z0-9_+-]+:(?::skin-tone-[2-6]:)?)|(@\p{L}[\p{L}\p{N}_.'-]*(?: \p{Lu}[\p{L}\p{N}_.'-]*){0,2})|(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])|([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})|((?<![\w+/.])(?:(?:\+?234|0)[\s-]?[789][01]\d|\+[1-9]\d{0,2})(?:[\s-]?\d){7,10}(?![\w/]))|((?<![\w+/.,₦$])\d{10,16}(?![\w/.,]\d))|((?<![\w@./-])(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:ng|com|org|net|io|co|app|dev|ai|me|edu|gov|uk|africa)(?:\/[^\s<>()]*[^\s<>().,!?;:'"])?(?![\w@-]))|(<@tfw:[0-9a-f-]{36}>)/gu;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    let t = m[0];
    // A mention's extra words stop after a word ending in "." (except a title like "Mr."), so
    // "@Salamat Alege. Your free entry task" lights up only "@Salamat Alege.".
    if (m[6]) {
      const words = t.split(" ");
      let n = 1;
      while (
        n < words.length &&
        !(
          words[n - 1]!.endsWith(".") &&
          !/^@?(mr|mrs|ms|miss|dr|engr|prof|sir)\.$/i.test(words[n - 1]!)
        )
      )
        n++;
      if (n < words.length) {
        t = words.slice(0, n).join(" ");
        re.lastIndex = m.index + t.length;
      }
    }
    const k = `${key}-${i++}`;
    if (m[1])
      out.push(
        <code
          key={k}
          className="rounded border border-black/10 bg-black/[0.04] px-1 py-px font-mono text-[0.85em] text-[#c01343]"
        >
          {t.slice(1, -1)}
        </code>,
      );
    else if (m[2])
      out.push(
        <strong key={k} className="font-bold">
          {inline(t.slice(1, -1), k, mentionNames)}
        </strong>,
      );
    else if (m[3])
      out.push(<em key={k}>{inline(t.slice(1, -1), k, mentionNames)}</em>);
    else if (m[4])
      out.push(<s key={k}>{inline(t.slice(1, -1), k, mentionNames)}</s>);
    else if (m[5]) {
      const e = emojiChar(t.slice(1, -1));
      out.push(
        e ? (
          <span key={k} title={t}>
            {e}
          </span>
        ) : (
          t
        ),
      );
    } else if (m[6]) {
      out.push(<MentionChip key={k} text={t} />);
    } else if (m[7]) {
      out.push(
        <a
          key={k}
          href={t}
          target="_blank"
          rel="noreferrer noopener"
          className="text-[#1264a3] hover:underline break-all"
        >
          {short.has(t) ? t.replace(/^https?:\/\//i, "") : t}
        </a>,
      );
    } else if (m[8]) {
      out.push(<ContactChip key={k} text={t} kind="email" />);
    } else if (m[9]) {
      out.push(<ContactChip key={k} text={t} kind="phone" />);
    } else if (m[10]) {
      out.push(<CopyNumber key={k} text={t} />);
    } else if (m[12]) {
      out.push(<TfwMention key={k} id={t.slice(6, -1)} />);
    } else if (m[11]) {
      out.push(
        <a
          key={k}
          href={`https://${t}`}
          target="_blank"
          rel="noreferrer noopener"
          className="text-[#1264a3] hover:underline break-all"
        >
          {t}
        </a>,
      );
    }
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Renders a message body the way Slack does: code blocks, quotes, lists, bold, italics, links. */
export function Rich({
  text,
  className,
  mentionNames = [],
}: {
  text: string;
  className?: string;
  mentionNames?: string[];
}) {
  if (!text) return null;
  const blocks = text.split(/```/);
  return (
    <div
      className={cn(
        "whitespace-pre-wrap break-words text-[15px] leading-[1.46] text-[#1d1c1d]",
        className,
      )}
    >
      {blocks.map((b, bi) =>
        bi % 2 === 1 ? (
          <pre
            key={bi}
            className="my-1 whitespace-pre-wrap rounded border border-black/10 bg-black/[0.03] p-2 font-mono text-[13px]"
          >
            {b.replace(/^\n/, "")}
          </pre>
        ) : (
          <Fragment key={bi}>
            {b.split("\n").map((line, li, arr) => {
              const nl = li < arr.length - 1 ? "\n" : "";
              if (/^>\s?/.test(line))
                return (
                  <span
                    key={li}
                    className="block border-l-4 border-black/15 pl-3 text-[#454245]"
                  >
                    {inline(
                      line.replace(/^>\s?/, ""),
                      `${bi}-${li}`,
                      mentionNames,
                    )}
                  </span>
                );
              if (/^\s*([•\-*])\s+/.test(line))
                return (
                  <span key={li} className="block pl-4 -indent-3">
                    {"• "}
                    {inline(
                      line.replace(/^\s*([•\-*])\s+/, ""),
                      `${bi}-${li}`,
                      mentionNames,
                    )}
                  </span>
                );
              return (
                <Fragment key={li}>
                  {inline(line, `${bi}-${li}`, mentionNames)}
                  {nl}
                </Fragment>
              );
            })}
          </Fragment>
        ),
      )}
    </div>
  );
}

export const plain = (text: string) =>
  collapseSlackLinks(text)
    .text.replace(
      /:([a-z0-9_+-]+(?:::skin-tone-[2-6])?):/g,
      (s, n) => emojiChar(n) ?? s,
    )
    .replace(/```/g, "")
    .replace(/[*_~`]/g, "")
    .trim();

export const firstUrl = (text: string) => text.match(URL_RE)?.[0] ?? null;

// ---- avatars -----------------------------------------------------------------------------------

const PALETTE = [
  "#00A86B",
  "#0b7a52",
  "#1d1c1d",
  "#2f7d5a",
  "#4a5d52",
  "#006e46",
  "#3b3b3b",
  "#12805c",
];
export const colorFor = (s: string) =>
  PALETTE[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

export function Avatar({
  author,
  name,
  src,
  size = 36,
  presence,
  rounded = "rounded-lg",
  ring,
}: {
  author?: Pick<Author, "name" | "avatar"> | null;
  name?: string;
  src?: string | null;
  size?: number;
  presence?: "active" | "away" | null;
  rounded?: string;
  ring?: string;
}) {
  const n = name ?? author?.name ?? "?";
  const img = src ?? author?.avatar ?? null;
  const dot = Math.max(8, Math.round(size * 0.3));
  return (
    <span
      className="relative inline-flex shrink-0"
      style={{ width: size, height: size }}
    >
      {img ? (
        <img
          src={img}
          alt=""
          loading="lazy"
          className={cn("h-full w-full object-cover", rounded)}
          referrerPolicy="no-referrer"
        />
      ) : (
        <span
          className={cn(
            "flex h-full w-full items-center justify-center font-bold text-white",
            rounded,
          )}
          style={{ background: colorFor(n), fontSize: Math.round(size * 0.4) }}
        >
          {initials(n)}
        </span>
      )}
      {presence && (
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 rounded-full border-2",
            ring ?? "border-white",
          )}
          style={{
            width: dot,
            height: dot,
            background: presence === "active" ? C.green : "transparent",
            boxShadow:
              presence === "away" ? "inset 0 0 0 2px #868686" : undefined,
          }}
        />
      )}
    </span>
  );
}

export function ChannelIcon({
  isPrivate,
  className,
}: {
  isPrivate: boolean;
  className?: string;
}) {
  return isPrivate ? (
    <Lock className={cn("h-[15px] w-[15px]", className)} strokeWidth={2.4} />
  ) : (
    <Hash className={cn("h-[15px] w-[15px]", className)} strokeWidth={2.4} />
  );
}

export const isChannel = (kind: string) =>
  kind === "channel" || kind === "project";
