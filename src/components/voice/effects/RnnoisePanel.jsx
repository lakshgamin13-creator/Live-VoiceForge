import SliderBox from '../SliderBox';

export default function RnnoisePanel({ params, onChange }) {
  return (
    <div className="flex flex-col gap-2">
      <SliderBox
        label="Denoise amount"
        value={params.mix}
        min={0}
        max={100}
        step={1}
        unit="%"
        onChange={(v) => onChange({ ...params, mix: v })}
      />
      <p className="text-[10px] text-slate-500 leading-snug">
        AI neural-network denoiser. 100% removes background noise while keeping your voice clear, even while you speak. Lower to keep some ambient sound. First use downloads a ~3 MB model (one time), with ~10 ms latency.
      </p>
    </div>
  );
}