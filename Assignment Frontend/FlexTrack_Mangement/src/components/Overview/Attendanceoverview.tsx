import React, { useState, useMemo, useEffect } from "react";
import {
  Card,
  Table,
  Select,
  Button,
  Tag,
  DatePicker,
  Row,
  Col,
  Spin,
  App,
  Typography,
} from "antd";
import { CalendarOutlined, DownloadOutlined } from "@ant-design/icons";
import type { Dayjs } from "dayjs";
import axios from "axios";

const { RangePicker } = DatePicker;
const { Title } = Typography;

interface AttendanceRecord {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    userRole: string;
    class?: string;
    section?: string;
    education?: string;
    department?: string;
  };
  date: string;
  markedAt: string;
  status: "Present" | "Absent";
}

interface DashboardAttendanceProps {
  dateRange: [Dayjs | null, Dayjs | null] | null;
  setDateRange: (dates: [Dayjs | null, Dayjs | null] | null) => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const DashboardAttendance: React.FC<DashboardAttendanceProps> = ({
  dateRange,
  setDateRange,
}) => {
  const { message } = App.useApp();
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [roleFilter, setRoleFilter] = useState<string>("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [attendanceRecords, setAttendanceRecords] = useState<
    AttendanceRecord[]
  >([]);
  const [userRole, setUserRole] = useState<string>("");
  const pageSize = 5;

  // Get auth token
  const getAuthConfig = () => {
    const token = localStorage.getItem("token");
    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  };

  // Fetch attendance records
  const fetchAttendanceRecords = async () => {
    setLoading(true);
    try {
      const params: any = {};

      if (dateRange && dateRange[0] && dateRange[1]) {
        params.startDate = dateRange[0].format("YYYY-MM-DD");
        params.endDate = dateRange[1].format("YYYY-MM-DD");
      }

      if (statusFilter !== "All") {
        params.status = statusFilter;
      }

      if (userRole === "admin" && roleFilter !== "All") {
        params.userRole = roleFilter;
      }

      const response = await axios.get(`${API_URL}/attendance/list`, {
        ...getAuthConfig(),
        params,
      });

      if (response.data.success) {
        const records = response.data.data.attendance || [];
        const role = response.data.data.userRole || "";

        setAttendanceRecords(records);

        if (!userRole) {
          setUserRole(role);
        }
      }
    } catch (error: any) {
      console.error("Error fetching attendance:", error);
      message.error("Failed to fetch attendance records");
    } finally {
      setLoading(false);
    }
  };

  // Get user role on mount
  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const response = await axios.get(`${API_URL}/auth/me`, getAuthConfig());
        if (response.data.success) {
          setUserRole(response.data.data.user.userRole);
        }
      } catch (error) {
        console.error("Error fetching user role:", error);
      }
    };

    fetchUserRole();
  }, []);

  // Fetch attendance when filters change
  useEffect(() => {
    if (userRole) {
      fetchAttendanceRecords();
    }
  }, [dateRange, statusFilter, roleFilter, userRole]);

  // Format data for table
  const tableData = useMemo(() => {
    return attendanceRecords.map((record) => ({
      key: record._id,
      name: record.userId?.name || "Unknown",
      email: record.userId?.email || "N/A",
      role: record.userId?.userRole || "N/A",
      class: record.userId?.class || "-",
      section: record.userId?.section || "-",
      date: new Date(record.date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
      markedAt: new Date(record.markedAt).toLocaleString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
      status: record.status,
    }));
  }, [attendanceRecords]);

  // Calculate summary statistics
  const summary = useMemo(() => {
    const totalPresent = attendanceRecords.filter(
      (r) => r.status === "Present"
    ).length;
    const totalAbsent = attendanceRecords.filter(
      (r) => r.status === "Absent"
    ).length;
    const total = attendanceRecords.length;
    const presentPercentage =
      total > 0 ? ((totalPresent / total) * 100).toFixed(1) : "0";

    return {
      totalPresent,
      totalAbsent,
      total,
      presentPercentage,
    };
  }, [attendanceRecords]);

  // Detect if any student data exists
  const hasStudentData = attendanceRecords.some(
    (record) => record?.userId?.userRole === "student"
  );

  // Define columns based on user role
  const columns = useMemo(() => {
    const baseColumns = [
      {
        title: "Name",
        dataIndex: "name",
        key: "name",
        width: userRole === "student" ? "30%" : "20%",
        ellipsis: true,
      },

      {
        title: "Email",
        dataIndex: "email",
        key: "email",
        width: "25%",
        ellipsis: true,
        responsive: ["md"] as any,
      },
    ];

    if (hasStudentData) {
      baseColumns.push(
        {
          title: "Class",
          dataIndex: "userId.class",
          key: "class",
          width: "8%",
          ellipsis: false,
          responsive: ["lg"] as any,
        },
        {
          title: "Section",
          dataIndex: "userId.section",
          key: "section",
          width: "8%",
          ellipsis: false,
          responsive: ["lg"] as any,
        }
      );
    }

    baseColumns.push(
      {
        title: "Date",
        dataIndex: "date",
        key: "date",
        width: "12%",
      } as any,
      {
        title: "Marked At",
        dataIndex: "markedAt",
        key: "markedAt",
        width: "10%",
        responsive: ["md"] as any,
      } as any,
      {
        title: "Status",
        dataIndex: "status",
        key: "status",
        width: "10%",
        render: (status: "Present" | "Absent") => (
          <Tag
            color={status === "Present" ? "#10b981" : "#ef4444"}
            style={{
              borderRadius: "12px",
              padding: "2px 10px",
              fontSize: "12px",
              border: "none",
              fontWeight: 500,
            }}
          >
            {status}
          </Tag>
        ),
      } as any
    );

    return baseColumns;
  }, [userRole]);

  // CSV Export Function
  const handleExportCSV = async () => {
    try {
      const params = new URLSearchParams();

      if (dateRange && dateRange[0] && dateRange[1]) {
        params.append("startDate", dateRange[0].format("YYYY-MM-DD"));
        params.append("endDate", dateRange[1].format("YYYY-MM-DD"));
      }

      if (statusFilter !== "All") {
        params.append("status", statusFilter);
      }

      if (userRole === "admin" && roleFilter !== "All") {
        params.append("userRole", roleFilter);
      }

      const response = await axios.get(
        `${API_URL}/attendance/export-csv?${params.toString()}`,
        {
          ...getAuthConfig(),
          responseType: "blob",
        }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;

      const contentDisposition = response.headers["content-disposition"];
      let filename = `attendance_${userRole}_${new Date().toISOString().split("T")[0]}.csv`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      message.success(`Exported ${tableData.length} records successfully`);
    } catch (error) {
      console.error("Error exporting CSV:", error);
      message.error("Failed to export CSV. Please try again.");
    }
  };

  return (
    <div
      style={{
        padding: "16px",
        minHeight: "100vh",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        width: "100%",
        overflowX: "hidden",
      }}
    >
      {/* Title */}
      <Title level={4} style={{ marginBottom: "20px", color: "#111827" }}>
        Attendance Records
      </Title>

      {/* Filters Row */}
      <Row gutter={[12, 12]} style={{ marginBottom: "20px" }}>
        {/* Date Range Picker */}
        <Col xs={24} sm={24} md={12} lg={10}>
          <RangePicker
            style={{ width: "100%" }}
            size="large"
            format="MMMM D, YYYY"
            placeholder={["Start Date", "End Date"]}
            suffixIcon={<CalendarOutlined style={{ color: "#6b7280" }} />}
            value={dateRange}
            onChange={(dates) =>
              setDateRange(dates as [Dayjs | null, Dayjs | null] | null)
            }
          />
        </Col>

        {/* Status Filter */}
        <Col xs={12} sm={8} md={6} lg={5}>
          <Select
            style={{ width: "100%" }}
            value={statusFilter}
            onChange={setStatusFilter}
            size="large"
          >
            <Select.Option value="All">All Status</Select.Option>
            <Select.Option value="Present">Present</Select.Option>
            <Select.Option value="Absent">Absent</Select.Option>
          </Select>
        </Col>

        {/* Role Filter - Only for Admin */}
        {userRole === "admin" && (
          <Col xs={12} sm={8} md={6} lg={5}>
            <Select
              style={{ width: "100%" }}
              value={roleFilter}
              onChange={setRoleFilter}
              size="large"
            >
              <Select.Option value="All">All Roles</Select.Option>
              <Select.Option value="teacher">Teachers</Select.Option>
              <Select.Option value="student">Students</Select.Option>
            </Select>
          </Col>
        )}

        {/* Export Button */}
        <Col
          xs={24}
          sm={8}
          md={6}
          lg={4}
          style={userRole !== "admin" ? { marginLeft: "auto" } : {}}
        >
          <Button
            type="primary"
            size="large"
            icon={<DownloadOutlined />}
            onClick={handleExportCSV}
            disabled={loading || tableData.length === 0}
            style={{
              width: "100%",
              backgroundColor: "#10b981",
              borderColor: "#10b981",
              fontWeight: 600,
              height: "40px",
              borderRadius: "8px",
            }}
          >
            Export CSV
          </Button>
        </Col>
      </Row>

      {/* Main Content Row */}
      <Row gutter={[16, 16]}>
        {/* Table Card */}
        <Col xs={24} lg={16}>
          <Card
            bordered={false}
            style={{
              borderRadius: "12px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            }}
            bodyStyle={{ padding: "16px" }}
          >
            <Spin spinning={loading}>
              <div style={{ overflowX: "auto" }}>
                <Table
                  columns={columns}
                  dataSource={tableData}
                  pagination={{
                    current: currentPage,
                    pageSize: pageSize,
                    total: tableData.length,
                    showSizeChanger: false,
                    position: ["bottomCenter"],
                    onChange: (page) => setCurrentPage(page),
                    showTotal: (total, range) =>
                      `${range[0]}-${range[1]} of ${total} records`,
                  }}
                  size="middle"
                  bordered={false}
                  scroll={{ x: "max-content" }}
                  locale={{
                    emptyText: loading
                      ? "Loading..."
                      : userRole === "student"
                        ? "No attendance records found for you"
                        : "No attendance records found",
                  }}
                />
              </div>
            </Spin>
          </Card>
        </Col>

        {/* Summary Card */}
        <Col xs={24} lg={8}>
          <Card
            title={
              <span
                style={{
                  fontSize: "16px",
                  fontWeight: 700,
                  color: "#111827",
                }}
              >
                {userRole === "student" ? "My Summary" : "Summary"}
              </span>
            }
            bordered={false}
            style={{
              borderRadius: "12px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            }}
            bodyStyle={{ padding: "20px" }}
          >
            <Row gutter={[0, 16]}>
              <Col span={24}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "15px",
                  }}
                >
                  <span style={{ color: "#111827", fontWeight: 500 }}>
                    Total Records:
                  </span>
                  <span style={{ fontWeight: 600, color: "#6b7280" }}>
                    {summary.total}
                  </span>
                </div>
              </Col>

              <Col span={24}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "15px",
                  }}
                >
                  <span style={{ color: "#111827", fontWeight: 500 }}>
                    Total Present:
                  </span>
                  <span
                    style={{
                      fontWeight: 600,
                      color: "#10b981",
                      fontSize: "16px",
                    }}
                  >
                    {summary.totalPresent}
                  </span>
                </div>
              </Col>

              <Col span={24}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "15px",
                  }}
                >
                  <span style={{ color: "#111827", fontWeight: 500 }}>
                    Total Absent:
                  </span>
                  <span
                    style={{
                      fontWeight: 600,
                      color: "#ef4444",
                      fontSize: "16px",
                    }}
                  >
                    {summary.totalAbsent}
                  </span>
                </div>
              </Col>

              <Col span={24}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "15px",
                    paddingTop: "12px",
                    borderTop: "1px solid #e5e7eb",
                  }}
                >
                  <span style={{ color: "#111827", fontWeight: 500 }}>
                    Attendance Rate:
                  </span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: "#3b82f6",
                      fontSize: "18px",
                    }}
                  >
                    {summary.presentPercentage}%
                  </span>
                </div>
              </Col>
            </Row>
          </Card>

          {/* Info Card - Only for Teacher/Student */}
          {(userRole === "teacher" || userRole === "student") && (
            <Card
              bordered={false}
              style={{
                borderRadius: "12px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                marginTop: "16px",
                backgroundColor: "#f0f9ff",
                border: "1px solid #bfdbfe",
              }}
              bodyStyle={{ padding: "16px" }}
            >
              <div style={{ fontSize: "13px", color: "#1e40af" }}>
                <strong>Note:</strong>{" "}
                {userRole === "teacher"
                  ? "You can view your attendance and all students' attendance records."
                  : "You can only view your own attendance records."}
              </div>
            </Card>
          )}
        </Col>
      </Row>
    </div>
  );
};

export default DashboardAttendance;
