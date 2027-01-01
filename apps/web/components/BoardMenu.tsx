"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "./useAuth";
import {
  CheckIcon,
  CloseIcon,
  HomeIcon,
  KeyboardIcon,
  LinkIcon,
  LogOutIcon,
  MenuIcon,
  PencilLineIcon,
  TrashIcon,
  UsersIcon,
} from "./ui/icons";

/** The shortcuts the board actually listens for, grouped by what they do. */
const SHORTCUTS: { group: string; items: [string, string][] }[] = [
  {
    group: "Tools",
    items: [
      ["V", "Select"],
      ["H", "Hand"],
      ["P", "Pen"],
      ["R", "Rectangle"],
      ["O", "Ellipse"],
      ["L", "Line"],
      ["A", "Arrow"],
      ["T", "Text"],
      ["E", "Eraser"],
    ],
  },
  {
    group: "Canvas",
    items: [
      ["Space + drag", "Pan"],
      ["Scroll", "Pan"],
      ["Ctrl + scroll", "Zoom"],
      ["Ctrl + 0", "Reset zoom"],
    ],
  },
  {
    group: "Selection",
    items: [
      ["Shift + click", "Add to selection"],
      ["Alt + drag", "Duplicate"],
      ["Delete", "Remove selected"],
      ["Esc", "Clear selection"],
    ],
  },
];

export default function BoardMenu({
  roomId,
  peers,
  onResetCanvas,
}: {
  roomId: string;
  peers: number;
  onResetCanvas: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<"menu" | "shortcuts">("menu");
  const [copied, setCopied] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [url, setUrl] = useState("");
  const { signOut } = useAuth();
  const router = useRouter();

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Read the URL after mount so server and client markup agree.
  useEffect(() => {
    setUrl(window.location.href);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  // Close on Escape or on a click outside, and hand focus back to the trigger.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  // Reset the panel and the confirmation step whenever the menu closes.
  useEffect(() => {
    if (open) return;
    setPanel("menu");
    setConfirmingReset(false);
  }, [open]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Clipboard can be blocked; the link is still visible in the address bar.
    }
  };

  const resetCanvas = () => {
    onResetCanvas();
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Board menu"
        onClick={() => setOpen((value) => !value)}
        className={
          "grid size-10 place-items-center rounded-[calc(var(--radius-island)-0.375rem)] " +
          "transition-colors duration-150 ease-out " +
          (open
            ? "bg-ink-700 text-ink-50"
            : "text-ink-400 hover:bg-ink-800 hover:text-ink-100")
        }
      >
        {open ? <CloseIcon className="size-4.5" /> : <MenuIcon className="size-4.5" />}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Board menu"
          className="absolute left-0 top-[calc(100%+0.5rem)] max-h-[calc(100vh-6rem)] w-72 origin-top-left overflow-y-auto rounded-surface bg-ink-900/95 p-1.5 backdrop-blur-md shadow-[0_0_0_1px_var(--hairline-strong),0_16px_40px_-12px_var(--shadow-deep)]"
        >
          {panel === "menu" ? (
            <>
              <div className="px-2.5 pb-2 pt-2">
                <p className="text-[13px] font-medium text-ink-50">
                  Room {roomId}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-400">
                  <UsersIcon className="size-3.5" />
                  <span className="tnum">{peers}</span>
                  {peers === 1 ? "person here" : "people here"}
                </p>
              </div>

              <Divider />

              <MenuItem
                icon={<LinkIcon className="size-4" />}
                label={copied ? "Link copied" : "Copy invite link"}
                trailing={
                  copied ? <CheckIcon className="size-4 text-good-500" /> : null
                }
                onSelect={copyLink}
              />
              <MenuItem
                icon={<PencilLineIcon className="size-4" />}
                label="Rename room"
                hint="Coming soon"
                disabled
                onSelect={() => {}}
              />

              <Divider />

              <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                <span className="text-[13px] text-ink-200">Theme</span>
                <ThemeToggle />
              </div>
              <MenuItem
                icon={<KeyboardIcon className="size-4" />}
                label="Keyboard shortcuts"
                onSelect={() => setPanel("shortcuts")}
              />

              <Divider />

              {confirmingReset ? (
                <div className="px-2.5 py-2">
                  <p className="text-[13px] text-ink-100">
                    Clear every shape on this board?
                  </p>
                  <p className="mt-0.5 text-[12px] text-ink-400">
                    This removes them for everyone here.
                  </p>
                  <div className="mt-2.5 flex gap-1.5">
                    <button
                      type="button"
                      onClick={resetCanvas}
                      className="h-8 flex-1 rounded-control bg-bad-500/15 px-2.5 text-[13px] font-medium text-bad-500 transition-colors duration-150 hover:bg-bad-500/25"
                    >
                      Clear board
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(false)}
                      className="h-8 flex-1 rounded-control px-2.5 text-[13px] text-ink-300 transition-colors duration-150 hover:bg-ink-800 hover:text-ink-100"
                    >
                      Keep it
                    </button>
                  </div>
                </div>
              ) : (
                <MenuItem
                  icon={<TrashIcon className="size-4" />}
                  label="Reset the canvas"
                  onSelect={() => setConfirmingReset(true)}
                />
              )}

              <MenuItem
                icon={<HomeIcon className="size-4" />}
                label="Back to your rooms"
                onSelect={() => router.push("/canvas")}
              />
              <MenuItem
                icon={<LogOutIcon className="size-4" />}
                label="Sign out"
                onSelect={signOut}
              />
            </>
          ) : (
            <>
              <div className="flex items-center gap-1 px-1 pb-1 pt-1">
                <button
                  type="button"
                  onClick={() => setPanel("menu")}
                  className="grid size-7 place-items-center rounded-control text-ink-400 transition-colors duration-150 hover:bg-ink-800 hover:text-ink-100"
                  aria-label="Back to board menu"
                >
                  <CloseIcon className="size-3.5" />
                </button>
                <span className="text-[13px] font-medium text-ink-50">
                  Keyboard shortcuts
                </span>
              </div>

              <Divider />

              <div className="px-2.5 py-1.5">
                {SHORTCUTS.map(({ group, items }) => (
                  <div key={group} className="py-1.5">
                    <p className="pb-1 text-[11px] uppercase tracking-wide text-ink-500">
                      {group}
                    </p>
                    <dl className="space-y-1">
                      {items.map(([keys, action]) => (
                        <div
                          key={keys}
                          className="flex items-center justify-between gap-3"
                        >
                          <dt className="text-[13px] text-ink-200">{action}</dt>
                          <dd>
                            <kbd className="rounded bg-ink-800 px-1.5 py-0.5 font-sans text-[11px] text-ink-300">
                              {keys}
                            </kbd>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Divider() {
  return <div aria-hidden="true" className="my-1 h-px bg-ink-800" />;
}

function MenuItem({
  icon,
  label,
  hint,
  trailing,
  disabled,
  onSelect,
}: {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  trailing?: React.ReactNode;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onSelect}
      className={
        "flex w-full items-center gap-2.5 rounded-control px-2.5 py-2 text-left text-[13px] " +
        "transition-colors duration-150 ease-out " +
        (disabled
          ? "cursor-not-allowed text-ink-500"
          : "text-ink-200 hover:bg-ink-800 hover:text-ink-50")
      }
    >
      <span className={disabled ? "text-ink-500" : "text-ink-400"}>{icon}</span>
      <span className="flex-1">{label}</span>
      {hint && <span className="text-[11px] text-ink-500">{hint}</span>}
      {trailing}
    </button>
  );
}
