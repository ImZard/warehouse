export const LOW_STOCK_THRESHOLD = 5;

export const PRODUCTS = [
    {
        key: 'gas',
        label: 'Gas LPG',
        unit: 'Tabung',
        border: 'border-amber-300',
        dot: 'bg-amber-400',
        accentText: 'text-amber-700',
    },
    {
        key: 'aqua',
        label: 'Aqua Galon',
        unit: 'Galon',
        border: 'border-sky-300',
        dot: 'bg-sky-400',
        accentText: 'text-sky-700',
    },
    {
        key: 'lemin',
        label: 'Le Minerale',
        unit: 'Galon',
        border: 'border-emerald-300',
        dot: 'bg-emerald-400',
        accentText: 'text-emerald-700',
    },
    {
        key: 'isiUlang',
        label: 'Air Isi Ulang',
        unit: 'Galon',
        border: 'border-violet-300',
        dot: 'bg-violet-400',
        accentText: 'text-violet-700',
    },
];

function getStockStatus(qty) {
    if (qty <= 0) {
        return { label: 'Stok Habis', badge: 'bg-red-100 text-red-700' };
    }
    if (qty <= LOW_STOCK_THRESHOLD) {
        return { label: 'Stok Menipis', badge: 'bg-amber-100 text-amber-800' };
    }
    return { label: 'Stok Aman', badge: 'bg-emerald-100 text-emerald-700' };
}

export default function StockCards({ stok = {}, onQuickAction }) {
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRODUCTS.map((product) => {
                const qty = Number(stok[product.key] ?? 0);
                const status = getStockStatus(qty);

                return (
                    <div
                        key={product.key}
                        className={`flex flex-col justify-between rounded-xl border-t-4 bg-white p-5 shadow-sm ${product.border}`}
                    >
                        <div>
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span className={`h-2.5 w-2.5 rounded-full ${product.dot}`} />
                                    <h3 className={`text-sm font-semibold uppercase tracking-wide ${product.accentText}`}>
                                        {product.label}
                                    </h3>
                                </div>
                                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${status.badge}`}>
                                    {status.label}
                                </span>
                            </div>

                            <div className="mt-4 flex items-baseline gap-2">
                                <span className="text-4xl font-bold text-gray-900">{qty}</span>
                                <span className="text-sm text-gray-500">{product.unit}</span>
                            </div>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3">
                            <button
                                type="button"
                                onClick={() => onQuickAction('in', product.key)}
                                className="rounded-md bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                                + Masuk
                            </button>
                            <button
                                type="button"
                                onClick={() => onQuickAction('out', product.key)}
                                className="rounded-md bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                            >
                                - Keluar
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
