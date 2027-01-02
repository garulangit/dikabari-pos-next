import { useLayoutEffect, useRef, useState } from "react";

export function formatRupiahInput(digits: string) {
  return digits.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// Reject fractions, negative amounts and ambiguous separators instead of changing their value.
export function pastedRupiah(value: string) {
  const text = value.trim().replace(/^Rp\s*/i, "");
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(text)) return null;
  return text.replaceAll(".", "");
}

type Props = {
  label: string;
  name?: string;
  min?: number;
  value?: number | string;
  defaultValue?: number;
  onValue?: (raw: string) => void;
  required?: boolean;
  readOnly?: boolean;
  placeholder?: string;
};

export function Rupiah({ label, name, value, defaultValue, min = 0, onValue,
  required = true, readOnly, placeholder }: Props) {
  const [local, setLocal] = useState(String(defaultValue ?? ""));
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const raw = String(value ?? local);
  const formatted = formatRupiahInput(raw);
  useLayoutEffect(() => {
    const el = input.current!;
    el.setCustomValidity(raw && Number(raw) < min ? "Minimum Rp" + formatRupiahInput(String(min)) : "");
    if (caret.current !== null) {
      const pos = formatted.length - caret.current;
      el.setSelectionRange(pos, pos);
      caret.current = null;
    }
  });
  function update(text: string, cursor: number) {
    const digits = text.replaceAll(".", "");
    if (!/^\d{0,12}$/.test(digits)) return;
    const next = formatRupiahInput(digits).replaceAll(".", "");
    const tail = text.slice(cursor).replaceAll(".", "").length;
    caret.current = tail + Math.floor(Math.max(0, tail - 1) / 3);
    setLocal(next);
    onValue?.(next);
  }
  return (
    <label>
      {label}
      <input ref={input} type="text" inputMode="numeric" autoComplete="off"
        value={formatted} required={required} readOnly={readOnly} placeholder={placeholder}
        onChange={({currentTarget: el}) => update(el.value, el.selectionStart ?? el.value.length)}
        onKeyDown={e=>{
          const el=e.currentTarget, start=el.selectionStart ?? 0;
          if(readOnly || start!==el.selectionEnd) return;
          if(e.key==="Backspace" && formatted[start-1]===".") el.setSelectionRange(start-2,start);
          if(e.key==="Delete" && formatted[start]===".") el.setSelectionRange(start,start+2);
        }}
        onPaste={e => {
          e.preventDefault();
          if (readOnly) return;
          const pasted = pastedRupiah(e.clipboardData.getData("text"));
          if (pasted === null) return;
          const el=e.currentTarget, start=el.selectionStart ?? 0;
          update(formatted.slice(0,start)+pasted+formatted.slice(el.selectionEnd ?? start),start+pasted.length);
        }}
      />
      {name && <input type="hidden" name={name} value={raw} />}
    </label>
  );
}
