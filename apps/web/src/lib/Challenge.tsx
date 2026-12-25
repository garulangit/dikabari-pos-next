import { useEffect, useRef } from "react";
type Turnstile = {
  render: (
    element: HTMLElement,
    options: { sitekey: string; action: string; size: "flexible" },
  ) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}
export function Challenge({ action }: { action: string }) {
  const element = useRef<HTMLDivElement>(null);
  const sitekey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  useEffect(() => {
    if (!sitekey) return;
    const src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    let script = document.querySelector<HTMLScriptElement>(
      'script[src="' + src + '"]',
    );
    let widget: string | undefined;
    const mount = () => {
      if (element.current)
        widget = window.turnstile?.render(element.current, {
          sitekey,
          action,
          size: "flexible",
        });
    };
    if (!script) {
      script = document.createElement("script");
      script.src = src;
      document.head.appendChild(script);
    }
    if (window.turnstile) mount();
    else script.addEventListener("load", mount);
    return () => {
      script.removeEventListener("load", mount);
      if (widget) window.turnstile?.remove(widget);
    };
  }, [action, sitekey]);
  return <div ref={element} />;
}
