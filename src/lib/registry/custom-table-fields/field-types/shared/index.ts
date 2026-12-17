

const colors = [
    'bg-red-100 text-red-800',
    'bg-orange-100 text-orange-800',
    'bg-amber-100 text-amber-800',
    'bg-yellow-100 text-yellow-800',
    'bg-lime-100 text-lime-800',
    'bg-green-100 text-green-800',
    'bg-emerald-100 text-emerald-800',
    'bg-teal-100 text-teal-800',
    'bg-cyan-100 text-cyan-800',
    'bg-sky-100 text-sky-800',
    'bg-blue-100 text-blue-800',
    'bg-indigo-100 text-indigo-800',
    'bg-violet-100 text-violet-800',
    'bg-purple-100 text-purple-800',
    'bg-fuchsia-100 text-fuchsia-800',
    'bg-pink-100 text-pink-800',
    'bg-rose-100 text-rose-800',

    // Red variations
    'bg-red-50 text-red-700',
    'bg-red-200 text-red-900',
    'bg-red-300 text-red-950',

    // Orange variations
    'bg-orange-50 text-orange-700',
    'bg-orange-200 text-orange-900',
    'bg-orange-300 text-orange-950',

    // Amber variations
    'bg-amber-50 text-amber-700',
    'bg-amber-200 text-amber-900',
    'bg-amber-300 text-amber-950',

    // Yellow variations
    'bg-yellow-50 text-yellow-700',
    'bg-yellow-200 text-yellow-900',
    'bg-yellow-300 text-yellow-950',

    // Lime variations
    'bg-lime-50 text-lime-700',
    'bg-lime-200 text-lime-900',
    'bg-lime-300 text-lime-950',

    // Green variations
    'bg-green-50 text-green-700',
    'bg-green-200 text-green-900',
    'bg-green-300 text-green-950',

    // Emerald variations
    'bg-emerald-50 text-emerald-700',
    'bg-emerald-200 text-emerald-900',
    'bg-emerald-300 text-emerald-950',

    // Teal variations
    'bg-teal-50 text-teal-700',
    'bg-teal-200 text-teal-900',
    'bg-teal-300 text-teal-950',

    // Cyan variations
    'bg-cyan-50 text-cyan-700',
    'bg-cyan-200 text-cyan-900',
    'bg-cyan-300 text-cyan-950',

    // Sky variations
    'bg-sky-50 text-sky-700',
    'bg-sky-200 text-sky-900',
    'bg-sky-300 text-sky-950',

    // Blue variations
    'bg-blue-50 text-blue-700',
    'bg-blue-200 text-blue-900',
    'bg-blue-300 text-blue-950',

    // Indigo variations
    'bg-indigo-50 text-indigo-700',
    'bg-indigo-200 text-indigo-900',
    'bg-indigo-300 text-indigo-950',

    // Violet variations
    'bg-violet-50 text-violet-700',
    'bg-violet-200 text-violet-900',
    'bg-violet-300 text-violet-950',

    // Purple variations
    'bg-purple-50 text-purple-700',
    'bg-purple-200 text-purple-900',
    'bg-purple-300 text-purple-950',

    // Fuchsia variations
    'bg-fuchsia-50 text-fuchsia-700',
    'bg-fuchsia-200 text-fuchsia-900',
    'bg-fuchsia-300 text-fuchsia-950',

    // Pink variations
    'bg-pink-50 text-pink-700',
    'bg-pink-200 text-pink-900',
    'bg-pink-300 text-pink-950',

    // Rose variations
    'bg-rose-50 text-rose-700',
    'bg-rose-200 text-rose-900',
    'bg-rose-300 text-rose-950',

    // Neutral colors
    'bg-slate-100 text-slate-800',
    'bg-gray-100 text-gray-800',
    'bg-zinc-100 text-zinc-800',
    'bg-neutral-100 text-neutral-800',
    'bg-stone-100 text-stone-800',

    // Neutral variations
    'bg-slate-50 text-slate-700',
    'bg-slate-200 text-slate-900',
    'bg-gray-50 text-gray-700',
    'bg-gray-200 text-gray-900',
    'bg-zinc-50 text-zinc-700',
    'bg-zinc-200 text-zinc-900',
    'bg-neutral-50 text-neutral-700',
    'bg-neutral-200 text-neutral-900',
    'bg-stone-50 text-stone-700',
    'bg-stone-200 text-stone-900',

    // Special colors
    'bg-primary/10 text-primary',
    'bg-secondary text-secondary-foreground',
    'bg-accent text-accent-foreground',
    'bg-muted text-muted-foreground'
];


export function getColor(text: string) {
    let hash = 0;

    for (let i = 0; i < text.length; i++) {
        hash = (hash * 31 + text.charCodeAt(i)) | 0;
    }

    return colors[Math.abs(hash) % colors.length];
}