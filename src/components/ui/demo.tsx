import KineticGrid from "@/components/ui/kinetic-grid";

export default function KubrionKineticGridDemo() {
  return (
    <KineticGrid globalColor="cad">
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center select-none">
        <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-950/40 px-3.5 py-1 text-xs font-mono font-bold tracking-wide text-cyan-300 shadow-lg shadow-cyan-500/10">
          <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
          KUBRION 1.0 • KINETIC CAD ENGINE
        </span>
        <h1 className="max-w-3xl text-4xl font-black tracking-tight text-white sm:text-6xl md:text-7xl">
          Malla Geométrica Interactiva
        </h1>
        <p className="mt-5 max-w-xl text-base text-slate-300 leading-relaxed font-sans">
          Mueve el cursor para deformar el retículo paramétrico en tiempo real con
          física suave (LERP) y haz clic en cualquier lugar para propagar ondas
          cinéticas de propagación.
        </p>
      </div>
    </KineticGrid>
  );
}

