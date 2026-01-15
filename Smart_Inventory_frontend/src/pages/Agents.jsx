import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import { Plus, Edit, Trash2 } from "lucide-react";

export default function Agents() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    phone: "",
    email: "",
    address: "",
    taxCode: "",
    contractNumber: "",
    contractDate: "",
    representative: {
      name: "",
      idCard: "",
      phone: "",
      email: "",
    },
    bankAccount: {
      bankName: "",
      accountNumber: "",
      accountHolder: "",
    },
    discountRate: 0,
    creditLimit: 0,
    description: "",
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      setLoading(true);
      const response = await api.get("/agents");
      const data = response.data?.data;
      setAgents(Array.isArray(data) ? data : data?.agents || []);
    } catch (error) {
      console.error("Error fetching agents:", error);
      setAgents([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (agent = null) => {
    if (agent) {
      setEditingAgent(agent);
      setFormData({
        code: agent.code || "",
        name: agent.name || "",
        phone: agent.phone || "",
        email: agent.email || "",
        address: agent.address || "",
        taxCode: agent.taxCode || "",
        contractNumber: agent.contractNumber || "",
        contractDate: agent.contractDate
          ? new Date(agent.contractDate).toISOString().split("T")[0]
          : "",
        representative: {
          name: agent.representative?.name || "",
          idCard: agent.representative?.idCard || "",
          phone: agent.representative?.phone || "",
          email: agent.representative?.email || "",
        },
        bankAccount: {
          bankName: agent.bankAccount?.bankName || "",
          accountNumber: agent.bankAccount?.accountNumber || "",
          accountHolder: agent.bankAccount?.accountHolder || "",
        },
        discountRate: agent.discountRate || 0,
        creditLimit: agent.creditLimit || 0,
        description: agent.description || "",
      });
    } else {
      setEditingAgent(null);
      setFormData({
        code: "",
        name: "",
        phone: "",
        email: "",
        address: "",
        taxCode: "",
        contractNumber: "",
        contractDate: "",
        representative: {
          name: "",
          idCard: "",
          phone: "",
          email: "",
        },
        bankAccount: {
          bankName: "",
          accountNumber: "",
          accountHolder: "",
        },
        discountRate: 0,
        creditLimit: 0,
        description: "",
      });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingAgent(null);
    setFormData({
      code: "",
      name: "",
      phone: "",
      email: "",
      address: "",
      taxCode: "",
      contractNumber: "",
      contractDate: "",
      representative: {
        name: "",
        idCard: "",
        phone: "",
        email: "",
      },
      bankAccount: {
        bankName: "",
        accountNumber: "",
        accountHolder: "",
      },
      discountRate: 0,
      creditLimit: 0,
      description: "",
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.code.trim()) {
      newErrors.code = "Mã đại lý là bắt buộc";
    }

    if (!formData.name.trim()) {
      newErrors.name = "Tên đại lý là bắt buộc";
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

    if (!formData.representative.name.trim()) {
      newErrors["representative.name"] = "Tên người đại diện là bắt buộc";
    }

    if (!formData.representative.idCard.trim()) {
      newErrors["representative.idCard"] = "CMND/CCCD là bắt buộc";
    }

    if (
      formData.representative.email &&
      !/^\S+@\S+\.\S+$/.test(formData.representative.email)
    ) {
      newErrors["representative.email"] = "Email người đại diện không hợp lệ";
    }

    if (
      formData.representative.phone &&
      !/^[0-9]{10,11}$/.test(formData.representative.phone)
    ) {
      newErrors["representative.phone"] =
        "Số điện thoại người đại diện không hợp lệ";
    }

    if (formData.discountRate < 0 || formData.discountRate > 100) {
      newErrors.discountRate = "Tỷ lệ chiết khấu phải từ 0 đến 100";
    }

    if (formData.creditLimit < 0) {
      newErrors.creditLimit = "Hạn mức tín dụng phải lớn hơn hoặc bằng 0";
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
        contractNumber: formData.contractNumber.trim() || undefined,
        contractDate: formData.contractDate || undefined,
        representative: {
          name: formData.representative.name.trim(),
          idCard: formData.representative.idCard.trim(),
          phone: formData.representative.phone.trim() || undefined,
          email: formData.representative.email.trim() || undefined,
        },
        bankAccount: {
          bankName: formData.bankAccount.bankName.trim() || undefined,
          accountNumber: formData.bankAccount.accountNumber.trim() || undefined,
          accountHolder: formData.bankAccount.accountHolder.trim() || undefined,
        },
        discountRate: Number(formData.discountRate) || 0,
        creditLimit: Number(formData.creditLimit) || 0,
        description: formData.description.trim() || undefined,
      };

      // Loại bỏ các trường undefined trong nested objects
      if (
        !payload.bankAccount.bankName &&
        !payload.bankAccount.accountNumber &&
        !payload.bankAccount.accountHolder
      ) {
        payload.bankAccount = undefined;
      } else {
        Object.keys(payload.bankAccount).forEach((key) => {
          if (payload.bankAccount[key] === undefined) {
            delete payload.bankAccount[key];
          }
        });
      }

      if (editingAgent) {
        await api.put(`/agents/${editingAgent._id}`, payload);
      } else {
        await api.post("/agents", payload);
      }

      handleCloseModal();
      fetchAgents();
    } catch (error) {
      const message = error.response?.data?.message || "Có lỗi xảy ra";
      alert(message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xóa đại lý này?")) return;

    try {
      await api.delete(`/agents/${id}`);
      fetchAgents();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const columns = [
    { header: "Mã", accessor: "code" },
    { header: "Tên đại lý", accessor: "name" },
    { header: "Điện thoại", accessor: "phone" },
    { header: "Email", accessor: "email" },
    { header: "Địa chỉ", accessor: "address" },
    {
      header: "Số hợp đồng",
      accessor: "contractNumber",
      render: (value) => value || "-",
    },
    {
      header: "Trạng thái",
      accessor: "isActive",
      render: (value) => (
        <span
          className={`px-2 py-1 rounded text-xs ${
            value ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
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
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Đại lý</h1>
        <Button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Thêm đại lý
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={agents}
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
        title={editingAgent ? "Chỉnh sửa đại lý" : "Thêm đại lý mới"}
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
                label="Mã đại lý"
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
                disabled={!!editingAgent}
                placeholder="VD: DL001"
              />

              <Input
                label="Tên đại lý"
                name="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                error={errors.name}
                required
                placeholder="Nhập tên đại lý"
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
                label="Số hợp đồng"
                name="contractNumber"
                value={formData.contractNumber}
                onChange={(e) =>
                  setFormData({ ...formData, contractNumber: e.target.value })
                }
                placeholder="Số hợp đồng"
              />
            </div>

            <div className="mt-4">
              <Input
                label="Ngày ký hợp đồng"
                name="contractDate"
                type="date"
                value={formData.contractDate}
                onChange={(e) =>
                  setFormData({ ...formData, contractDate: e.target.value })
                }
              />
            </div>
          </div>

          {/* Người đại diện */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Người đại diện
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Họ tên"
                name="representativeName"
                value={formData.representative.name}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    representative: {
                      ...formData.representative,
                      name: e.target.value,
                    },
                  })
                }
                error={errors["representative.name"]}
                required
                placeholder="Họ tên người đại diện"
              />

              <Input
                label="CMND/CCCD"
                name="representativeIdCard"
                value={formData.representative.idCard}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    representative: {
                      ...formData.representative,
                      idCard: e.target.value,
                    },
                  })
                }
                error={errors["representative.idCard"]}
                required
                placeholder="Số CMND/CCCD"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <Input
                label="Điện thoại"
                name="representativePhone"
                value={formData.representative.phone}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    representative: {
                      ...formData.representative,
                      phone: e.target.value,
                    },
                  })
                }
                error={errors["representative.phone"]}
                placeholder="10-11 số"
              />

              <Input
                label="Email"
                name="representativeEmail"
                type="email"
                value={formData.representative.email}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    representative: {
                      ...formData.representative,
                      email: e.target.value,
                    },
                  })
                }
                error={errors["representative.email"]}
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

          {/* Thông tin kinh doanh */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Thông tin kinh doanh
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Tỷ lệ chiết khấu (%)"
                name="discountRate"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={formData.discountRate}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    discountRate: parseFloat(e.target.value) || 0,
                  })
                }
                error={errors.discountRate}
                placeholder="0-100"
              />

              <Input
                label="Hạn mức tín dụng (VNĐ)"
                name="creditLimit"
                type="number"
                min="0"
                value={formData.creditLimit}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    creditLimit: parseFloat(e.target.value) || 0,
                  })
                }
                error={errors.creditLimit}
                placeholder="0"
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
              placeholder="Ghi chú thêm về đại lý"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              {editingAgent ? "Cập nhật" : "Thêm mới"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
