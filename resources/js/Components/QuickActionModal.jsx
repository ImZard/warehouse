import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import DangerButton from '@/Components/DangerButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import TextInput from '@/Components/TextInput';
import { formatRupiah, getProductMeta } from '@/Components/StockCards';

export default function QuickActionModal({
    show,
    initialMode = 'in',
    initialProduct = '',
    products = [],
    onClose,
}) {
    const fallbackProduct = products[0]?.productName ?? '';
    const { data, setData, post, processing, errors, clearErrors } = useForm({
        type: initialMode,
        product: initialProduct || fallbackProduct,
        quantity: '1',
        price_type: 'priceReal',
        out_amount: '',
        notes: '',
    });

    useEffect(() => {
        if (show) {
            clearErrors();
            setData({
                type: initialMode,
                product: initialProduct || fallbackProduct,
                quantity: '1',
                price_type: 'priceReal',
                out_amount: '',
                notes: '',
            });
        }
    }, [show, initialMode, initialProduct, fallbackProduct]);

    const currentProduct = products.find((p) => p.productName === data.product) ?? products[0];
    const meta = getProductMeta(currentProduct?.productName ?? data.product);
    const currentStock = Number(currentProduct?.stok ?? 0);
    const qtyNumber = Math.max(0, parseInt(data.quantity || '0', 10) || 0);
    const projectedStock = data.type === 'in' ? currentStock + qtyNumber : currentStock - qtyNumber;
    const selectedUnitPrice = Number(currentProduct?.[data.price_type] ?? 0);
    const outAmountNumber = Math.max(0, parseInt(data.out_amount || '0', 10) || 0);
    const balanceAmount = data.type === 'in' ? outAmountNumber : Math.round(qtyNumber * selectedUnitPrice);
    const isInsufficient = data.type === 'out' && qtyNumber > currentStock;
    const isInvalidInbound = data.type === 'in' && data.out_amount === '';

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!currentProduct || qtyNumber <= 0 || isInsufficient || isInvalidInbound || processing) {
            return;
        }

        post(route('stok.mutate'), {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <Modal show={show} maxWidth="md" onClose={onClose}>
            <form onSubmit={handleSubmit} className="p-6">
                <h2 className="text-lg font-semibold text-gray-900">
                    {data.type === 'in' ? 'Barang Masuk (Restock)' : 'Barang Keluar (Penjualan)'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                    Transaksi akan memperbarui <span className="font-medium">stok</span> dan mencatat pemasukan/pengeluaran.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-gray-100 p-1">
                    <button
                        type="button"
                        onClick={() => setData('type', 'in')}
                        className={`rounded-md py-2 text-sm font-medium transition ${
                            data.type === 'in'
                                ? 'bg-white text-emerald-700 shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        Barang Masuk
                    </button>
                    <button
                        type="button"
                        onClick={() => setData('type', 'out')}
                        className={`rounded-md py-2 text-sm font-medium transition ${
                            data.type === 'out'
                                ? 'bg-white text-rose-700 shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        Barang Keluar
                    </button>
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="productKey" value="Produk" />
                    <select
                        id="productKey"
                        value={data.product}
                        onChange={(e) => setData('product', e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    >
                        {products.map((product) => {
                            const itemMeta = getProductMeta(product.productName);
                            return (
                                <option key={product.productName} value={product.productName}>
                                    {itemMeta.label} (Stok: {Number(product.stok ?? 0)} {itemMeta.unit})
                                </option>
                            );
                        })}
                    </select>
                    <InputError message={errors.product} className="mt-1" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="quantity" value={`Jumlah (${meta.unit})`} />
                    <TextInput
                        id="quantity"
                        type="number"
                        inputMode="numeric"
                        min="1"
                        value={data.quantity}
                        onChange={(e) => setData('quantity', e.target.value)}
                        className="mt-1 block w-full"
                        required
                    />
                    <InputError message={errors.quantity} className="mt-1" />
                </div>

                {data.type === 'in' ? (
                    <div className="mt-4">
                        <InputLabel htmlFor="outAmount" value="Nominal Pengeluaran Restock (Rp)" />
                        <TextInput
                            id="outAmount"
                            type="number"
                            inputMode="numeric"
                            min="0"
                            step="100"
                            placeholder="Contoh: 150000"
                            value={data.out_amount}
                            onChange={(e) => setData('out_amount', e.target.value)}
                            className="mt-1 block w-full"
                            required
                        />
                        <InputError message={errors.out_amount} className="mt-1" />
                    </div>
                ) : (
                    <div className="mt-4">
                        <InputLabel value="Harga Penjualan" />
                        <div className="mt-1 grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setData('price_type', 'priceReal')}
                                className={`rounded-md border px-3 py-2 text-left text-xs transition ${
                                    data.price_type === 'priceReal'
                                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800'
                                        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                                }`}
                            >
                                <div className="font-semibold">Harga Jual</div>
                                <div>{formatRupiah(currentProduct?.priceReal ?? 0)}</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => setData('price_type', 'priceWarung')}
                                className={`rounded-md border px-3 py-2 text-left text-xs transition ${
                                    data.price_type === 'priceWarung'
                                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800'
                                        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                                }`}
                            >
                                <div className="font-semibold">Harga Warung</div>
                                <div>{formatRupiah(currentProduct?.priceWarung ?? 0)}</div>
                            </button>
                        </div>
                        <InputError message={errors.price_type} className="mt-1" />
                    </div>
                )}

                <div className="mt-4">
                    <InputLabel htmlFor="notes" value="Catatan (Opsional)" />
                    <TextInput
                        id="notes"
                        type="text"
                        placeholder="Contoh: Kulakan agen / Warung Bu Siti"
                        value={data.notes}
                        onChange={(e) => setData('notes', e.target.value)}
                        className="mt-1 block w-full"
                    />
                    <InputError message={errors.notes} className="mt-1" />
                </div>

                <div className="mt-4 space-y-1.5 rounded-lg bg-gray-50 p-3 text-sm">
                    <div className="flex justify-between text-gray-600">
                        <span>Stok Saat Ini</span>
                        <span className="font-medium text-gray-900">
                            {currentStock} {meta.unit}
                        </span>
                    </div>
                    {data.type === 'out' && (
                        <div className="flex justify-between text-gray-600">
                            <span>Harga Terpilih ({data.price_type === 'priceReal' ? 'Jual' : 'Warung'})</span>
                            <span className="font-medium text-gray-900">{formatRupiah(selectedUnitPrice)}</span>
                        </div>
                    )}
                    <div className="flex justify-between">
                        <span className="text-gray-600">Perkiraan Stok Akhir</span>
                        <span className={`font-semibold ${isInsufficient ? 'text-red-600' : 'text-gray-900'}`}>
                            {projectedStock} {meta.unit}
                        </span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 pt-1.5">
                        <span className="text-gray-600">
                            Catat ke Balance ({data.type === 'in' ? 'Pengeluaran' : 'Pemasukan'})
                        </span>
                        <span className={`font-semibold ${data.type === 'in' ? 'text-rose-700' : 'text-emerald-700'}`}>
                            {formatRupiah(balanceAmount)}
                        </span>
                    </div>
                    {data.type === 'out' && selectedUnitPrice <= 0 && (
                        <p className="pt-1 text-xs font-medium text-amber-700">
                            Harga terpilih masih Rp 0 — pemasukan akan tercatat Rp 0.
                        </p>
                    )}
                    {isInsufficient && (
                        <p className="pt-1 text-xs font-medium text-red-600">
                            Stok tidak mencukupi untuk pengeluaran sejumlah {qtyNumber} {meta.unit}.
                        </p>
                    )}
                </div>

                <InputError message={errors.supabase} className="mt-3" />

                <div className="mt-6 flex justify-end gap-3">
                    <SecondaryButton type="button" onClick={onClose} disabled={processing}>
                        Batal
                    </SecondaryButton>
                    {data.type === 'in' ? (
                        <PrimaryButton disabled={!currentProduct || processing || qtyNumber <= 0 || isInvalidInbound}>
                            {processing ? 'Menyimpan...' : 'Simpan Masuk'}
                        </PrimaryButton>
                    ) : (
                        <DangerButton disabled={!currentProduct || processing || qtyNumber <= 0 || isInsufficient}>
                            {processing ? 'Menyimpan...' : 'Simpan Keluar'}
                        </DangerButton>
                    )}
                </div>
            </form>
        </Modal>
    );
}
