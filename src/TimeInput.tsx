import { type InputHTMLAttributes } from "react";
import { minutes, timeValue } from "./model";
type Props = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "onInput" | "type"
> & { value: number | null; onValue: (value: number | null) => void };
export function TimeInput({ value, onValue, ...props }: Props) {
  const read = (input: HTMLInputElement) => {
    const next = input.value ? minutes(input.value) : null;
    if (next !== value) onValue(next);
  };
  // Time pickers differ in when they emit change. Capture input immediately and
  // keep change as a fallback, so the displayed time and search state agree.
  return (
    <input
      {...props}
      type="time"
      value={value === null ? "" : timeValue(value)}
      onInput={(e) => read(e.currentTarget)}
      onChange={(e) => read(e.currentTarget)}
    />
  );
}
