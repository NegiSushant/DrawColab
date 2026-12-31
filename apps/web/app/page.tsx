import Link from "next/link";
import AppHeader from "../components/AppHeader";
import HeroActions from "../components/HeroActions";
import {
  CircleIcon,
  EraserIcon,
  PenIcon,
  RectIcon,
  TextIcon,
} from "../components/ui/icons";

const tools = [
  { Icon: PenIcon, name: "Pen" },
  { Icon: RectIcon, name: "Rectangle" },
  { Icon: CircleIcon, name: "Ellipse" },
  { Icon: TextIcon, name: "Text" },
  { Icon: EraserIcon, name: "Eraser" },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-280 flex-col px-6">
      <AppHeader />

      <section className="flex flex-1 flex-col justify-center py-16">
        <h1 className="max-w-[18ch] text-[clamp(2.25rem,6vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
          Draw together, on the same board, right now.
        </h1>

        <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-ink-300">
          Open a room and everyone in it sees each stroke as you make it. Shapes
          and text stay put when you close the tab, and anyone can erase what
          they no longer need.
        </p>

        <HeroActions />

        <div className="mt-14 flex flex-wrap items-center gap-x-6 gap-y-3">
          {tools.map(({ Icon, name }) => (
            <span
              key={name}
              className="inline-flex items-center gap-2 text-[13px] text-ink-400"
            >
              <Icon className="size-4 text-ink-300" />
              {name}
            </span>
          ))}
        </div>
      </section>

      <footer className="flex h-16 items-center border-t border-ink-800 text-[13px] text-ink-500">
        Built with Next.js, Express and Postgres.
      </footer>
    </main>
  );
}
