export const LOW_STOCK_THRESHOLD = 5;

const PRODUCT_META = {
    gasLpg: {
        label: 'Gas LPG',
        unit: 'Tabung',
        border: 'border-amber-300',
        dot: 'bg-amber-400',
        accentText: 'text-amber-700',
    },
    gas: {
        label: 'Gas LPG',
        unit: 'Tabung',
        border: 'border-amber-300',
        dot: 'bg-amber-400',
        accentText: 'text-amber-700',
    },
    aqua: {
        label: 'Aqua Galon',
        unit: 'Galon',
        border: 'border-sky-300',
        dot: 'bg-sky-400',
        accentText: 'text-sky-700',
    },
    lemin: {
        label: 'Le Minerale',
        unit: 'Galon',
        border: 'border-emerald-300',
        dot: 'bg-emerald-400',
        accentText: 'text-emerald-700',
    },
    isiUlang: {
        label: 'Air Isi Ulang',
        unit: 'Galon',
        border: 'border-violet-300',
        dot: 'bg-violet-400',
        accentText: 'text-violet-700',
    },
    crystalline: {
        label: 'Crystalline',
        unit: 'Galon',
        border: 'border-cyan-300',
        dot: 'bg-cyan-400',
        accentText: 'text-cyan-700',
    },
    pristine: {
        label: 'Pristine',
        unit: 'Galon',
        border: 'border-indigo-300',
        dot: 'bg-indigo-400',
        accentText: 'text-indigo-700',
    },
};

const DEFAULT_META = {
    unit: 'Unit',
    border: 'border-slate-300',
    dot: 'bg-slate-400',
    accentText: 'text-slate-700',
};

export function getProductMeta(productName) {
    return PRODUCT_META[productName] ?? { ...DEFAULT_META, label: productName };
}

export function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(amount || 0));
}

function getStockStatus(qty) {
    if (qty <= 0) {
        return { label: 'Stok Habis', badge: 'bg-red-100 text-red-700' };
    }
    if (qty <= LOW_STOCK_THRESHOLD) {
        return { label: 'Stok Menipis', badge: 'bg-amber-100 text-amber-800' };
    }
    return { label: 'Stok Aman', badge: 'bg-emerald-100 text-emerald-700' };
}

export default function StockCards({ products = [], readOnly = false, onQuickAction, onEditPrice }) {
    if (products.length === 0) {
        return (
            <div className="rounded-xl bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Belum ada data produk di tabel <span className="font-semibold">stok</span> Supabase.
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
                const meta = getProductMeta(product.productName);
                const qty = Number(product.stok ?? 0);
                const priceReal = Number(product.priceReal ?? 0);
                const priceWarung = Number(product.priceWarung ?? 0);
                const status = getStockStatus(qty);

                return (
                    <div
                        key={product.productName}
                        className={`flex flex-col justify-between rounded-xl border-t-4 bg-white p-5 shadow-sm ${meta.border}`}
                    >
                        <div>
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                                    <h3 className={`text-sm font-semibold uppercase tracking-wide ${meta.accentText}`}>
                                        {meta.label}
                                    </h3>
                                </div>
                                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${status.badge}`}>
                                    {status.label}
                                </span>
                            </div>

                            <div className="mt-4 flex items-baseline gap-2">
                                <span className="text-4xl font-bold text-gray-900">{qty}</span>
                                <span className="text-sm text-gray-500">{meta.unit}</span>
                            </div>

                            <div className="mt-3 space-y-1 text-xs">
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-500">Harga Jual</span>
                                    <span className={priceReal > 0 ? 'font-medium text-gray-800' : 'font-medium text-amber-600'}>
                                        {priceReal > 0 ? formatRupiah(priceReal) : 'Belum diatur'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-500">Harga Warung</span>
                                    <span className={priceWarung > 0 ? 'font-medium text-gray-800' : 'font-medium text-amber-600'}>
                                        {priceWarung > 0 ? formatRupiah(priceWarung) : 'Belum diatur'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {!readOnly && (
                            <div className="mt-4 space-y-2 border-t border-gray-100 pt-3">
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => onQuickAction('in', product.productName)}
                                        className="min-h-[44px] rounded-md bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    >
                                        + Masuk
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onQuickAction('out', product.productName)}
                                        className="min-h-[44px] rounded-md bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                                    >
                                        - Keluar
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onEditPrice(product)}
                                    className="min-h-[44px] w-full rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    Atur Harga
                                </button>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
