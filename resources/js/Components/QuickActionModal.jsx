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
        notes: '',
    });

    useEffect(() => {
        if (show) {
            clearErrors();
            setData({
                type: initialMode,
                product: initialProduct || fallbackProduct,
                quantity: '1',
                notes: '',
            });
        }
    }, [show, initialMode, initialProduct, fallbackProduct]);

    const currentProduct = products.find((p) => p.productName === data.product) ?? products[0];
    const meta = getProductMeta(currentProduct?.productName ?? data.product);
    const currentStock = Number(currentProduct?.stok ?? 0);
    const unitPrice = Number(currentProduct?.price ?? 0);
    const qtyNumber = Math.max(0, parseInt(data.quantity || '0', 10) || 0);
    const projectedStock = data.type === 'in' ? currentStock + qtyNumber : currentStock - qtyNumber;
    const balanceAmount = Math.round(qtyNumber * unitPrice);
    const isInsufficient = data.type === 'out' && qtyNumber > currentStock;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!currentProduct || qtyNumber <= 0 || isInsufficient || processing) {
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
                    Transaksi akan memperbarui tabel <span className="font-medium">stok</span> dan mencatat nilai ke{' '}
                    <span className="font-medium">Balance</span>.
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
                                    {itemMeta.label} (Stok: {Number(product.stok ?? 0)} {itemMeta.unit} •{' '}
                                    {formatRupiah(product.price)})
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
                        min="1"
                        value={data.quantity}
                        onChange={(e) => setData('quantity', e.target.value)}
                        className="mt-1 block w-full"
                        required
                    />
                    <InputError message={errors.quantity} className="mt-1" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="notes" value="Catatan (Opsional)" />
                    <TextInput
                        id="notes"
                        type="text"
                        placeholder="Contoh: Kulakan agen / Pembeli warung"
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
                    <div className="flex justify-between text-gray-600">
                        <span>Harga Satuan</span>
                        <span className="font-medium text-gray-900">{formatRupiah(unitPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">Perkiraan Stok Akhir</span>
                        <span className={`font-semibold ${isInsufficient ? 'text-red-600' : 'text-gray-900'}`}>
                            {projectedStock} {meta.unit}
                        </span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 pt-1.5">
                        <span className="text-gray-600">
                            Catat ke Balance ({data.type === 'in' ? 'Out' : 'Income'})
                        </span>
                        <span className={`font-semibold ${data.type === 'in' ? 'text-rose-700' : 'text-emerald-700'}`}>
                            {formatRupiah(balanceAmount)}
                        </span>
                    </div>
                    {unitPrice <= 0 && (
                        <p className="pt-1 text-xs font-medium text-amber-700">
                            Harga produk masih Rp 0 — nilai transaksi Balance akan tercatat Rp 0.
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
                        <PrimaryButton disabled={!currentProduct || processing || qtyNumber <= 0}>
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
