import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import { Plus, Edit, Trash2 } from "lucide-react";

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    phone: "",
    email: "",
    address: "",
    taxCode: "",
    contactPerson: {
      name: "",
      phone: "",
      email: "",
      position: "",
    },
    bankAccount: {
      bankName: "",
      accountNumber: "",
      accountHolder: "",
    },
    description: "",
    rating: 0,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const response = await api.get("/suppliers");
      const data = response.data?.data;
      setSuppliers(Array.isArray(data) ? data : data?.suppliers || []);
    } catch (error) {
      console.error("Error fetching suppliers:", error);
      setSuppliers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (supplier = null) => {
    if (supplier) {
      setEditingSupplier(supplier);
      setFormData({
        code: supplier.code || "",
        name: supplier.name || "",
        phone: supplier.phone || "",
        email: supplier.email || "",
        address: supplier.address || "",
        taxCode: supplier.taxCode || "",
        contactPerson: {
          name: supplier.contactPerson?.name || "",
          phone: supplier.contactPerson?.phone || "",
          email: supplier.contactPerson?.email || "",
          position: supplier.contactPerson?.position || "",
        },
        bankAccount: {
          bankName: supplier.bankAccount?.bankName || "",
          accountNumber: supplier.bankAccount?.accountNumber || "",
          accountHolder: supplier.bankAccount?.accountHolder || "",
        },
        description: supplier.description || "",
        rating: supplier.rating || 0,
      });
    } else {
      setEditingSupplier(null);
      setFormData({
        code: "",
        name: "",
        phone: "",
        email: "",
        address: "",
        taxCode: "",
        contactPerson: {
          name: "",
          phone: "",
          email: "",
          position: "",
        },
        bankAccount: {
          bankName: "",
          accountNumber: "",
          accountHolder: "",
        },
        description: "",
        rating: 0,
      });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingSupplier(null);
    setFormData({
      code: "",
      name: "",
      phone: "",
      email: "",
      address: "",
      taxCode: "",
      contactPerson: {
        name: "",
        phone: "",
        email: "",
        position: "",
      },
      bankAccount: {
        bankName: "",
        accountNumber: "",
        accountHolder: "",
      },
      description: "",
      rating: 0,
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.code.trim()) {
      newErrors.code = "Mã nhà cung cấp là bắt buộc";
    }

    if (!formData.name.trim()) {
      newErrors.name = "Tên nhà cung cấp là bắt buộc";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Số điện thoại là bắt buộc";
    } else if (!/^[0-9]{10,11}$/.test(formData.phone)) {
      newErrors.phone = "Số điện thoại không hợp lệ (10-11 số)";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Địa chỉ là bắt buộc";
    }

    if (formData.email && !/^\S+@\S+\.\S+$/.test(formData.email)) {
      newErrors.email = "Email không hợp lệ";
    }

    if (
      formData.contactPerson.email &&
      !/^\S+@\S+\.\S+$/.test(formData.contactPerson.email)
    ) {
      newErrors["contactPerson.email"] = "Email người liên hệ không hợp lệ";
    }

    if (
      formData.contactPerson.phone &&
      !/^[0-9]{10,11}$/.test(formData.contactPerson.phone)
    ) {
      newErrors["contactPerson.phone"] =
        "Số điện thoại người liên hệ không hợp lệ";
    }

    if (formData.rating < 0 || formData.rating > 5) {
      newErrors.rating = "Đánh giá phải từ 0 đến 5";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const payload = {
        code: formData.code.trim().toUpperCase(),
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || undefined,
        address: formData.address.trim(),
        taxCode: formData.taxCode.trim() || undefined,
        contactPerson: {
          name: formData.contactPerson.name.trim() || undefined,
          phone: formData.contactPerson.phone.trim() || undefined,
          email: formData.contactPerson.email.trim() || undefined,
          position: formData.contactPerson.position.trim() || undefined,
        },
        bankAccount: {
          bankName: formData.bankAccount.bankName.trim() || undefined,
          accountNumber: formData.bankAccount.accountNumber.trim() || undefined,
          accountHolder: formData.bankAccount.accountHolder.trim() || undefined,
        },
        description: formData.description.trim() || undefined,
        rating: Number(formData.rating) || 0,
      };

      // Loại bỏ các trường undefined trong nested objects
      if (!payload.contactPerson.name && !payload.contactPerson.phone && !payload.contactPerson.email && !payload.contactPerson.position) {
        payload.contactPerson = undefined;
      } else {
        Object.keys(payload.contactPerson).forEach(key => {
          if (payload.contactPerson[key] === undefined) {
            delete payload.contactPerson[key];
          }
        });
      }

      if (!payload.bankAccount.bankName && !payload.bankAccount.accountNumber && !payload.bankAccount.accountHolder) {
        payload.bankAccount = undefined;
      } else {
        Object.keys(payload.bankAccount).forEach(key => {
          if (payload.bankAccount[key] === undefined) {
            delete payload.bankAccount[key];
          }
        });
      }

      if (editingSupplier) {
        await api.put(`/suppliers/${editingSupplier._id}`, payload);
      } else {
        await api.post("/suppliers", payload);
      }

      handleCloseModal();
      fetchSuppliers();
    } catch (error) {
      const message = error.response?.data?.message || "Có lỗi xảy ra";
      alert(message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xóa nhà cung cấp này?")) return;

    try {
      await api.delete(`/suppliers/${id}`);
      fetchSuppliers();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const columns = [
    { header: "Mã", accessor: "code" },
    { header: "Tên nhà cung cấp", accessor: "name" },
    { header: "Điện thoại", accessor: "phone" },
    { header: "Email", accessor: "email" },
    { header: "Địa chỉ", accessor: "address" },
    {
      header: "Trạng thái",
      accessor: "isActive",
      render: (value) => (
        <span
          className={`px-2 py-1 rounded text-xs ${
            value
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {value ? "Hoạt động" : "Không hoạt động"}
        </span>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Quản lý Nhà cung cấp
        </h1>
        <Button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Thêm nhà cung cấp
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={suppliers}
          actions={(row) => (
            <div className="flex gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenModal(row);
                }}
                className="text-blue-600 hover:text-blue-800"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(row._id);
                }}
                className="text-red-600 hover:text-red-800"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={
          editingSupplier
            ? "Chỉnh sửa nhà cung cấp"
            : "Thêm nhà cung cấp mới"
        }
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Thông tin cơ bản */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Thông tin cơ bản
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Mã nhà cung cấp"
                name="code"
                value={formData.code}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    code: e.target.value.toUpperCase(),
                  })
                }
                error={errors.code}
                required
                disabled={!!editingSupplier}
                placeholder="VD: NCC001"
              />

              <Input
                label="Tên nhà cung cấp"
                name="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                error={errors.name}
                required
                placeholder="Nhập tên nhà cung cấp"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <Input
                label="Số điện thoại"
                name="phone"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                error={errors.phone}
                required
                placeholder="10-11 số"
              />

              <Input
                label="Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                error={errors.email}
                placeholder="example@email.com"
              />
            </div>

            <div className="mt-4">
              <Input
                label="Địa chỉ"
                name="address"
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
                error={errors.address}
                required
                placeholder="Nhập địa chỉ đầy đủ"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <Input
                label="Mã số thuế"
                name="taxCode"
                value={formData.taxCode}
                onChange={(e) =>
                  setFormData({ ...formData, taxCode: e.target.value })
                }
                placeholder="Mã số thuế (nếu có)"
              />

              <Input
                label="Đánh giá (0-5)"
                name="rating"
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={formData.rating}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    rating: parseFloat(e.target.value) || 0,
                  })
                }
                error={errors.rating}
                placeholder="0"
              />
            </div>
          </div>

          {/* Người liên hệ */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Người liên hệ (tùy chọn)
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Họ tên"
                name="contactPersonName"
                value={formData.contactPerson.name}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    contactPerson: {
                      ...formData.contactPerson,
                      name: e.target.value,
                    },
                  })
                }
                placeholder="Họ tên người liên hệ"
              />

              <Input
                label="Chức vụ"
                name="contactPersonPosition"
                value={formData.contactPerson.position}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    contactPerson: {
                      ...formData.contactPerson,
                      position: e.target.value,
                    },
                  })
                }
                placeholder="Chức vụ"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <Input
                label="Điện thoại"
                name="contactPersonPhone"
                value={formData.contactPerson.phone}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    contactPerson: {
                      ...formData.contactPerson,
                      phone: e.target.value,
                    },
                  })
                }
                error={errors["contactPerson.phone"]}
                placeholder="10-11 số"
              />

              <Input
                label="Email"
                name="contactPersonEmail"
                type="email"
                value={formData.contactPerson.email}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    contactPerson: {
                      ...formData.contactPerson,
                      email: e.target.value,
                    },
                  })
                }
                error={errors["contactPerson.email"]}
                placeholder="example@email.com"
              />
            </div>
          </div>

          {/* Tài khoản ngân hàng */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Tài khoản ngân hàng (tùy chọn)
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Tên ngân hàng"
                name="bankName"
                value={formData.bankAccount.bankName}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    bankAccount: {
                      ...formData.bankAccount,
                      bankName: e.target.value,
                    },
                  })
                }
                placeholder="Tên ngân hàng"
              />

              <Input
                label="Số tài khoản"
                name="accountNumber"
                value={formData.bankAccount.accountNumber}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    bankAccount: {
                      ...formData.bankAccount,
                      accountNumber: e.target.value,
                    },
                  })
                }
                placeholder="Số tài khoản"
              />
            </div>

            <div className="mt-4">
              <Input
                label="Chủ tài khoản"
                name="accountHolder"
                value={formData.bankAccount.accountHolder}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    bankAccount: {
                      ...formData.bankAccount,
                      accountHolder: e.target.value,
                    },
                  })
                }
                placeholder="Tên chủ tài khoản"
              />
            </div>
          </div>

          {/* Mô tả */}
          <div>
            <Input
              label="Mô tả"
              name="description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Ghi chú thêm về nhà cung cấp"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              {editingSupplier ? "Cập nhật" : "Thêm mới"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
