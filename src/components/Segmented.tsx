type SegmentedProps<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

export const Segmented = <T extends string>({ label, options, value, onChange }: SegmentedProps<T>) => (
  <div className="seg" role="group" aria-label={label}>
    {options.map(option => (
      <button
        key={option.value}
        className={`seg-btn${option.value === value ? ' on' : ''}`}
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
      >
        {option.label}
      </button>
    ))}
  </div>
);
