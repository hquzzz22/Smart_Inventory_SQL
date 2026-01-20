import { Printer, X } from "lucide-react";
import { useEffect } from "react";

export default function PrintIssue({ issue, onClose }) {
  useEffect(() => {
    if (issue) {
      // Trigger print when component mounts
      setTimeout(() => {
        window.print();
      }, 100);
    }
  }, [issue]);

  if (!issue) return null;

  const formatDate = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("vi-VN");
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("vi-VN").format(amount || 0);
  };

  const calculateSubtotal = () => {
    return issue.items?.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const discount = issue.discount || 0;
    return subtotal - discount;
  };

  return (
    <>
      {/* Print Button - Hidden when printing */}
      <div className="no-print fixed top-4 right-4 z-50">
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            In phiếu
          </button>
          <button
            onClick={onClose}
            className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 flex items-center gap-2"
          >
            <X className="w-4 h-4" />
            Đóng
          </button>
        </div>
      </div>

      {/* Print Content */}
      <div className="print-container bg-white p-8 max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-6 border-b-2 border-gray-800 pb-4">
          <h1 className="text-2xl font-bold uppercase mb-2">
            PHIẾU XUẤT KHO
          </h1>
          <p className="text-sm text-gray-600">Số phiếu: {issue.code}</p>
        </div>

        {/* Issue Info */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <p className="text-sm font-semibold mb-2">Thông tin phiếu:</p>
            <div className="space-y-1 text-sm">
              <p>
                <span className="font-medium">Ngày xuất:</span>{" "}
                {formatDate(issue.issueDate)}
              </p>
              <p>
                <span className="font-medium">Kho xuất:</span>{" "}
                {issue.warehouse?.name || issue.warehouse?.code || "-"}
              </p>
              <p>
                <span className="font-medium">Loại xuất:</span>{" "}
                {issue.issueType === "SALE" ? "Bán hàng" : "Sản xuất"}
              </p>
              {issue.issueType === "SALE" && issue.agent && (
                <p>
                  <span className="font-medium">Đại lý:</span>{" "}
                  {issue.agent?.name || issue.agent?.code || "-"}
                </p>
              )}
              {issue.issueType === "SALE" && issue.salesOrder && (
                <p>
                  <span className="font-medium">Đơn bán hàng:</span>{" "}
                  {issue.salesOrder}
                </p>
              )}
              {issue.issueType === "PRODUCTION" && issue.productionOrder && (
                <p>
                  <span className="font-medium">Lệnh sản xuất:</span>{" "}
                  {issue.productionOrder?.code || "-"}
                </p>
              )}
              {issue.contractNumber && (
                <p>
                  <span className="font-medium">Số hợp đồng:</span>{" "}
                  {issue.contractNumber}
                </p>
              )}
              <p>
                <span className="font-medium">Trạng thái:</span>{" "}
                {issue.status === "COMPLETED"
                  ? "Hoàn thành"
                  : issue.status === "APPROVED"
                  ? "Đã duyệt"
                  : issue.status === "PENDING"
                  ? "Chờ duyệt"
                  : "Nháp"}
              </p>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">Thông tin người nhận:</p>
            <div className="space-y-1 text-sm">
              <p>
                <span className="font-medium">Người nhận:</span>{" "}
                {issue.receiver || "-"}
              </p>
              {issue.receiverAddress && (
                <p>
                  <span className="font-medium">Địa chỉ:</span>{" "}
                  {issue.receiverAddress}
                </p>
              )}
              {issue.receiverPhone && (
                <p>
                  <span className="font-medium">Số điện thoại:</span>{" "}
                  {issue.receiverPhone}
                </p>
              )}
              {issue.issueType === "SALE" && issue.salesOrderDate && (
                <p>
                  <span className="font-medium">Ngày đơn bán:</span>{" "}
                  {formatDate(issue.salesOrderDate)}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="mb-6">
          <table className="w-full border-collapse border border-gray-800">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-800 px-3 py-2 text-left text-sm font-semibold">
                  STT
                </th>
                <th className="border border-gray-800 px-3 py-2 text-left text-sm font-semibold">
                  Mã sản phẩm
                </th>
                <th className="border border-gray-800 px-3 py-2 text-left text-sm font-semibold">
                  Tên sản phẩm
                </th>
                <th className="border border-gray-800 px-3 py-2 text-center text-sm font-semibold">
                  Đơn vị
                </th>
                <th className="border border-gray-800 px-3 py-2 text-right text-sm font-semibold">
                  Số lượng
                </th>
                <th className="border border-gray-800 px-3 py-2 text-right text-sm font-semibold">
                  Đơn giá
                </th>
                <th className="border border-gray-800 px-3 py-2 text-right text-sm font-semibold">
                  Thành tiền
                </th>
              </tr>
            </thead>
            <tbody>
              {issue.items?.map((item, index) => (
                <tr key={index}>
                  <td className="border border-gray-800 px-3 py-2 text-sm">
                    {index + 1}
                  </td>
                  <td className="border border-gray-800 px-3 py-2 text-sm">
                    {item.product?.code || "-"}
                  </td>
                  <td className="border border-gray-800 px-3 py-2 text-sm">
                    {item.product?.name || "-"}
                  </td>
                  <td className="border border-gray-800 px-3 py-2 text-center text-sm">
                    {item.product?.unit || "-"}
                  </td>
                  <td className="border border-gray-800 px-3 py-2 text-right text-sm">
                    {formatCurrency(item.quantity || 0)}
                  </td>
                  <td className="border border-gray-800 px-3 py-2 text-right text-sm">
                    {formatCurrency(item.price || 0)}
                  </td>
                  <td className="border border-gray-800 px-3 py-2 text-right text-sm font-medium">
                    {formatCurrency(item.amount || 0)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td
                  colSpan="6"
                  className="border border-gray-800 px-3 py-2 text-right text-sm"
                >
                  Tạm tính:
                </td>
                <td className="border border-gray-800 px-3 py-2 text-right text-sm">
                  {formatCurrency(calculateSubtotal())} đ
                </td>
              </tr>
              {issue.discount > 0 && (
                <tr>
                  <td
                    colSpan="6"
                    className="border border-gray-800 px-3 py-2 text-right text-sm"
                  >
                    Giảm giá:
                  </td>
                  <td className="border border-gray-800 px-3 py-2 text-right text-sm">
                    -{formatCurrency(issue.discount || 0)} đ
                  </td>
                </tr>
              )}
              <tr className="bg-gray-100 font-bold">
                <td
                  colSpan="6"
                  className="border border-gray-800 px-3 py-2 text-right"
                >
                  TỔNG CỘNG:
                </td>
                <td className="border border-gray-800 px-3 py-2 text-right">
                  {formatCurrency(calculateTotal())} đ
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Note */}
        {issue.note && (
          <div className="mb-6">
            <p className="text-sm font-semibold mb-1">Ghi chú:</p>
            <p className="text-sm border border-gray-300 p-2 rounded">
              {issue.note}
            </p>
          </div>
        )}

        {/* Signatures */}
        <div className="grid grid-cols-3 gap-8 mt-8">
          <div className="text-center">
            <p className="text-sm font-semibold mb-8">Người nhận hàng</p>
            <p className="text-sm italic">(Ký, ghi rõ họ tên)</p>
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold mb-8">Thủ kho</p>
            <p className="text-sm italic">(Ký, ghi rõ họ tên)</p>
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold mb-8">Kế toán</p>
            <p className="text-sm italic">(Ký, ghi rõ họ tên)</p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-xs text-gray-600 border-t pt-4">
          <p>Phiếu được in từ hệ thống quản lý kho - {new Date().toLocaleDateString("vi-VN")}</p>
        </div>
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print-container,
          .print-container * {
            visibility: visible;
          }
          .print-container {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 20px;
          }
          .no-print {
            display: none !important;
          }
          @page {
            margin: 1cm;
            size: A4;
          }
        }
        @media screen {
          .print-container {
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
            margin: 20px auto;
          }
        }
      `}</style>
    </>
  );
}






















