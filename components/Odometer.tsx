/**
 * A number that rolls like an odometer when it changes (the CSS-only technique from the saved reel): each digit is a
 * 0 to 9 column behind a one-line window, moved by `translate`. Columns are keyed from the right, so the ones digit
 * stays the ones digit while the number grows or shrinks, and only digits that changed move.
 *
 * The columns are hidden from screen readers; pass `label` for the text they should read instead.
 */
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export default function Odometer({ value, label }: { value: string; label: string }) {
  const chars = value.split('');
  return (
    <>
      <span className="odo" aria-hidden="true">
        {chars.map((ch, i) => {
          const fromRight = chars.length - i;
          if (/\d/.test(ch)) {
            return (
              <span className="odo-digit" key={`d${fromRight}`}>
                <span style={{ '--d': Number(ch) } as React.CSSProperties}>
                  {DIGITS.map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </span>
              </span>
            );
          }
          return (
            <span className="odo-static" key={`s${fromRight}${ch}`}>
              {ch}
            </span>
          );
        })}
      </span>
      <span className="visually-hidden">{label}</span>
    </>
  );
}
