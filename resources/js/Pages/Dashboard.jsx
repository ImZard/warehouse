import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import StockCards, { formatRupiah, getProductMeta, LOW_STOCK_THRESHOLD } from '@/Components/StockCards';

export default function Dashboard({
    auth,
    errors,
    products = [],
    balances = [],
    movements = [],
    supabaseError = null,
}) {
    const totalUnit = products.reduce((sum, p) => sum + Number(p.stok ?? 0), 0);
    const lowStockItems = products.filter((p) => Number(p.stok ?? 0) <= LOW_STOCK_THRESHOLD);
    const totalIncome = balances.reduce((sum, b) => sum + Number(b.Income ?? 0), 0);
    const totalOut = balances.reduce((sum, b) => sum + Number(b.Out ?? 0), 0);

    return (
        <AuthenticatedLayout
            auth={auth}
            errors={errors}
            header={
                <div>
                    <h2 className="text-xl font-semibold leading-tight text-gray-800">
                        Dashboard Warehouse Stok
                    </h2>
                    <p className="text-sm text-gray-500">
                        Total stok: <span className="font-semibold text-gray-800">{totalUnit}</span> unit ({products.length} produk)
                    </p>
                </div>
            }
        >
            <Head title="Dashboard Warehouse" />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {supabaseError && (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            {supabaseError}
                        </div>
                    )}

                    {lowStockItems.length > 0 && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                            <span className="font-semibold">Peringatan Stok Menipis: </span>
                            {lowStockItems
                                .map((item) => `${getProductMeta(item.productName).label} (${Number(item.stok ?? 0)})`)
                                .join(', ')}{' '}
                            — batas minimum {LOW_STOCK_THRESHOLD} unit.
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                        <div className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Income</p>
                            <p className="mt-1.5 text-lg font-bold text-emerald-700 sm:mt-2 sm:text-2xl">
                                {formatRupiah(totalIncome)}
                            </p>
                        </div>
                        <div className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Out</p>
                            <p className="mt-1.5 text-lg font-bold text-rose-700 sm:mt-2 sm:text-2xl">
                                {formatRupiah(totalOut)}
                            </p>
                        </div>
                        <div className="col-span-2 rounded-xl bg-white p-4 shadow-sm sm:col-span-1 sm:p-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Selisih Balance</p>
                            <p className="mt-1.5 text-lg font-bold text-gray-900 sm:mt-2 sm:text-2xl">
                                {formatRupiah(totalIncome - totalOut)}
                            </p>
                        </div>
                    </div>

                    <StockCards products={products} readOnly />

                    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
                        <div className="border-b border-gray-100 px-4 py-4 sm:px-6">
                            <h3 className="text-base font-semibold text-gray-900">Riwayat Pemasukan dan Pengeluaran</h3>
                        </div>
                        {balances.length === 0 ? (
                            <p className="px-6 py-8 text-center text-sm text-gray-500">
                                Belum ada catatan pemasukan dan pengeluaran.
                            </p>
                        ) : (
                            <>
                                <div className="divide-y divide-gray-100 sm:hidden">
                                    {balances.map((row) => {
                                        const isOut = Number(row.Out ?? 0) > 0;
                                        return (
                                            <div key={row.id} className="flex items-center justify-between px-4 py-3 text-sm">
                                                <div>
                                                    <div className="font-medium text-gray-900">
                                                        {getProductMeta(row.produk).label}
                                                    </div>
                                                    <div className="text-xs text-gray-500">{row.Tanggal || '-'}</div>
                                                </div>
                                                <div className="text-right">
                                                    <div className={`font-semibold ${isOut ? 'text-rose-700' : 'text-emerald-700'}`}>
                                                        {isOut ? `-${formatRupiah(row.Out)}` : `+${formatRupiah(row.Income)}`}
                                                    </div>
                                                    <div className="text-xs text-gray-400">
                                                        {isOut ? 'Pengeluaran' : 'Pemasukan'}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="hidden overflow-x-auto sm:block">
                                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                                        <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            <tr>
                                                <th className="px-6 py-3">Tanggal</th>
                                                <th className="px-6 py-3">Produk</th>
                                                <th className="px-6 py-3">Pengeluaran</th>
                                                <th className="px-6 py-3">Pemasukan</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 bg-white">
                                            {balances.map((row) => (
                                                <tr key={row.id}>
                                                    <td className="whitespace-nowrap px-6 py-3 text-gray-500">
                                                        {row.Tanggal || '-'}
                                                    </td>
                                                    <td className="whitespace-nowrap px-6 py-3 font-medium text-gray-900">
                                                        {getProductMeta(row.produk).label}
                                                    </td>
                                                    <td className="whitespace-nowrap px-6 py-3 font-semibold text-rose-700">
                                                        {Number(row.Out ?? 0) > 0 ? formatRupiah(row.Out) : '-'}
                                                    </td>
                                                    <td className="whitespace-nowrap px-6 py-3 font-semibold text-emerald-700">
                                                        {Number(row.Income ?? 0) > 0 ? formatRupiah(row.Income) : '-'}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
                        <div className="border-b border-gray-100 px-4 py-4 sm:px-6">
                            <h3 className="text-base font-semibold text-gray-900">Riwayat Mutasi Terakhir</h3>
                        </div>
                        {movements.length === 0 ? (
                            <p className="px-6 py-8 text-center text-sm text-gray-500">
                                Belum ada catatan transaksi masuk atau keluar.
                            </p>
                        ) : (
                            <>
                                <div className="divide-y divide-gray-100 sm:hidden">
                                    {movements.map((item) => {
                                        const meta = getProductMeta(item.product);
                                        const isInbound = item.type === 'in';
                                        return (
                                            <div key={item.id} className="space-y-1 px-4 py-3 text-sm">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-medium text-gray-900">{meta.label}</span>
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                                            isInbound ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                                                        }`}
                                                    >
                                                        {isInbound ? '+' : '-'}{item.quantity} {meta.unit}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between text-xs text-gray-500">
                                                    <span>
                                                        Stok: {item.stock_before} &rarr; {item.stock_after}
                                                    </span>
                                                    <span>
                                                        {new Date(item.created_at).toLocaleString('id-ID', {
                                                            dateStyle: 'short',
                                                            timeStyle: 'short',
                                                        })}
                                                    </span>
                                                </div>
                                                {(item.notes || item.user?.name) && (
                                                    <div className="text-xs text-gray-500">
                                                        {item.notes || '-'} &bull; {item.user?.name || '-'}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="hidden overflow-x-auto sm:block">
                                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                                        <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            <tr>
                                                <th className="px-6 py-3">Waktu</th>
                                                <th className="px-6 py-3">Produk</th>
                                                <th className="px-6 py-3">Tipe</th>
                                                <th className="px-6 py-3">Jumlah</th>
                                                <th className="px-6 py-3">Stok</th>
                                                <th className="px-6 py-3">Catatan</th>
                                                <th className="px-6 py-3">Petugas</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 bg-white">
                                            {movements.map((item) => {
                                                const meta = getProductMeta(item.product);
                                                const isInbound = item.type === 'in';
                                                return (
                                                    <tr key={item.id}>
                                                        <td className="whitespace-nowrap px-6 py-3 text-gray-500">
                                                            {new Date(item.created_at).toLocaleString('id-ID', {
                                                                dateStyle: 'short',
                                                                timeStyle: 'short',
                                                            })}
                                                        </td>
                                                        <td className="whitespace-nowrap px-6 py-3 font-medium text-gray-900">
                                                            {meta.label}
                                                        </td>
                                                        <td className="whitespace-nowrap px-6 py-3">
                                                            <span
                                                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                                    isInbound
                                                                        ? 'bg-emerald-100 text-emerald-700'
                                                                        : 'bg-rose-100 text-rose-700'
                                                                }`}
                                                            >
                                                                {isInbound ? 'Masuk' : 'Keluar'}
                                                            </span>
                                                        </td>
                                                        <td className="whitespace-nowrap px-6 py-3 font-semibold text-gray-900">
                                                            {isInbound ? '+' : '-'}{item.quantity} {meta.unit}
                                                        </td>
                                                        <td className="whitespace-nowrap px-6 py-3 text-gray-600">
                                                            {item.stock_before} &rarr; {item.stock_after}
                                                        </td>
                                                        <td className="px-6 py-3 text-gray-600">
                                                            {item.notes || '-'}
                                                        </td>
                                                        <td className="whitespace-nowrap px-6 py-3 text-gray-500">
                                                            {item.user?.name || '-'}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
