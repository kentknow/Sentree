"use client";

import { useEffect, useState } from "react";
import { Thermometer, Droplets, Battery, Lock, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/useProfile";

type Thresholds = {
  soil_low: number;
  soil_normal: number;
  soil_high: number;
  temp_min: number;
  temp_max: number;
  humidity_min: number;
  humidity_max: number;
  battery_alert: number;
};

const FIELDS = Object.keys({
  soil_low: 0, soil_normal: 0, soil_high: 0, temp_min: 0,
  temp_max: 0, humidity_min: 0, humidity_max: 0, battery_alert: 0,
} satisfies Thresholds) as (keyof Thresholds)[];

function Slider({
  label, value, max, unit, onChange,
}: {
  label: string; value: number; max: number; unit: string; onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-12">{label}</span>
      <input
        type="range" min={0} max={max} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-emerald-400 h-1.5 bg-[#0e1714] rounded-lg cursor-pointer"
      />
      <span className="w-12 bg-[#111e1a] px-2 py-0.5 rounded text-center border border-emerald-900/50">
        {value}{unit}
      </span>
    </div>
  );
}

export default function ThresholdPanel() {
  const { isAdmin, loading: profileLoading } = useProfile();
  const [values, setValues] = useState<Thresholds | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    createClient()
      .from("alert_thresholds")
      .select(FIELDS.join(", "))
      .eq("id", 1)
      .single()
      .then(({ data, error }) => {
        if (error || !data) setLoadError(error?.message ?? "Thresholds not found.");
        else setValues(data as unknown as Thresholds);
      });
  }, [isAdmin]);

  const set = (key: keyof Thresholds) => (v: number) => {
    setMessage(null);
    setValues((prev) => (prev ? { ...prev, [key]: v } : prev));
  };

  const handleSave = async () => {
    if (!values) return;
    if (values.soil_low > values.soil_normal || values.soil_normal > values.soil_high) {
      setMessage({ ok: false, text: "Soil thresholds must go Low ≤ Normal ≤ High." });
      return;
    }
    if (values.temp_min > values.temp_max || values.humidity_min > values.humidity_max) {
      setMessage({ ok: false, text: "Each min must be lower than its max." });
      return;
    }
    setSaving(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { error, count } = await supabase
      .from("alert_thresholds")
      .update({ ...values, updated_at: new Date().toISOString(), updated_by: user?.id }, { count: "exact" })
      .eq("id", 1);
    setSaving(false);
    if (error || count === 0) {
      setMessage({ ok: false, text: error?.message ?? "Not saved: you don't have permission." });
    } else {
      setMessage({ ok: true, text: "Thresholds saved." });
    }
  };

  const shell = (children: React.ReactNode) => (
    <div className="bg-[#182622]/90 border border-emerald-800/40 rounded-3xl p-6 shadow-xl space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Threshold Configuration
        </h2>
        {isAdmin && (
          <span className="flex items-center gap-1 text-[10px] text-emerald-300 bg-emerald-900/50 border border-emerald-700/50 px-2 py-0.5 rounded-full">
            <ShieldCheck className="w-3 h-3" /> Admin
          </span>
        )}
      </div>
      {children}
    </div>
  );

  if (profileLoading) {
    return shell(<p className="text-xs text-slate-400">Checking access…</p>);
  }

  if (!isAdmin) {
    return shell(
      <div className="flex flex-col items-center text-center py-10 gap-3">
        <div className="w-12 h-12 rounded-full bg-[#111e1a] border border-emerald-900/60 flex items-center justify-center">
          <Lock className="w-5 h-5 text-amber-400" />
        </div>
        <p className="text-sm font-medium text-slate-200">Administrators only</p>
        <p className="text-xs text-slate-400 max-w-xs">
          Alert thresholds can only be viewed and changed by an Administrator.
          Contact your admin if a threshold needs adjusting.
        </p>
      </div>
    );
  }

  if (loadError) {
    return shell(<p className="text-xs text-rose-300">Couldn&apos;t load thresholds: {loadError}</p>);
  }

  if (!values) {
    return shell(<p className="text-xs text-slate-400">Loading thresholds…</p>);
  }

  return shell(
    <>
      <div>
        <p className="text-sm font-medium text-slate-200 mb-3">Soil &amp; Moisture Thresholds</p>
        <div className="space-y-3 text-xs text-slate-300">
          <Slider label="Low" value={values.soil_low} max={100} unit="%" onChange={set("soil_low")} />
          <Slider label="Normal" value={values.soil_normal} max={100} unit="%" onChange={set("soil_normal")} />
          <Slider label="High" value={values.soil_high} max={100} unit="%" onChange={set("soil_high")} />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-slate-200">Air Temperature Limits</p>
          <Thermometer className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="space-y-3 text-xs text-slate-300">
          <Slider label="min" value={values.temp_min} max={50} unit="°C" onChange={set("temp_min")} />
          <Slider label="max" value={values.temp_max} max={50} unit="°C" onChange={set("temp_max")} />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-slate-200">Humidity Range</p>
          <Droplets className="w-4 h-4 text-cyan-400" />
        </div>
        <div className="space-y-3 text-xs text-slate-300">
          <Slider label="min" value={values.humidity_min} max={100} unit="%" onChange={set("humidity_min")} />
          <Slider label="max" value={values.humidity_max} max={100} unit="%" onChange={set("humidity_max")} />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-slate-200">Battery Alert Threshold</p>
          <Battery className="w-4 h-4 text-amber-400" />
        </div>
        <div className="text-xs text-slate-300">
          <Slider label="below" value={values.battery_alert} max={100} unit="%" onChange={set("battery_alert")} />
        </div>
      </div>

      {message && (
        <p className={`text-xs text-center ${message.ok ? "text-emerald-300" : "text-rose-300"}`}>
          {message.text}
        </p>
      )}

      <div className="pt-2 flex justify-center">
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-2.5 rounded-full border border-emerald-400 text-emerald-100 font-medium hover:bg-emerald-900/40 disabled:opacity-60 transition text-sm"
        >
          {saving ? "Saving…" : "Save Thresholds"}
        </button>
      </div>
    </>
  );
}
