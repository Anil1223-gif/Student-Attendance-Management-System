"use client";
import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../redux/store";
import {
  fetchAttendanceReport,
  fetchProductivityReport,
  exportReport,
  clearError,
  clearReports,
} from "../../redux/slices/exportSlice";
import {
  fetchDepartments,
  fetchEmployeesAsync,
} from "../../redux/slices/shiftsSlice";
import {
  Card,
  Row,
  Col,
  Button,
  Typography,
  Select,
  Divider,
  Modal,
  Table,
  Tag,
  DatePicker,
  App,
  Space,
  Input,
  Spin,
} from "antd";
import {
  CalendarOutlined,
  DownloadOutlined,
  FileTextOutlined,
  RiseOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

const { Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

interface Employee {
  name: string;
  email: string;
  profileImage?: string;
  specificRole: string;
  shift?: string;
  weeklyHours?: number;
  payAmount?: number;
  payType?: string;
  currency?: string;
  userRole?: string;
}

interface ReportFile {
  id: string;
  name: string;
  date: string;
  type: string;
}

export default function ExportModal() {
  const { message } = App.useApp();
  const dispatch = useDispatch<AppDispatch>();

  const {
    attendanceRecords,
    productivityRecords,
    loading,
    error,
    exportLoading,
  } = useSelector((state: RootState) => state.export);

  const [loggedInUser, setLoggedInUser] = useState<any>({});
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [recentReports, setRecentReports] = useState<ReportFile[]>([]);

  const [attendanceModal, setAttendanceModal] = useState(false);
  const [productivityModal, setProductivityModal] = useState(false);

  const [selectedEmployee, setSelectedEmployee] = useState<string>("all");
  const [searchText, setSearchText] = useState("");

  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(
    null
  );
  const [selectedReportType, setSelectedReportType] = useState<string | null>(
    null
  );
  const [selectedReportEmployee, setSelectedReportEmployee] =
    useState<string>("all");
  const [reportEmployeeSearch, setReportEmployeeSearch] = useState("");
  const [dateRange, setDateRange] = useState<any>(null);
  const [reportFormat, setReportFormat] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const savedReports: ReportFile[] = JSON.parse(
      localStorage.getItem("recentReports") || "[]"
    );
    setRecentReports(savedReports);
  }, []);

  const { employees: reduxEmployees, departments: reduxDepartments } =
    useSelector((state: RootState) => state.shifts);

  useEffect(() => {
    if (loggedInUser.userRole === "admin") {
      dispatch(fetchEmployeesAsync());
      dispatch(fetchDepartments());
    }
  }, [loggedInUser.userRole, dispatch]);

  useEffect(() => {
    if (loggedInUser.userRole === "admin") {
      if (reduxEmployees.length > 0) {
        setEmployees(reduxEmployees);
      }
      if (reduxDepartments.length > 0) {
        setDepartments(reduxDepartments);
      }
    }
  }, [reduxEmployees, reduxDepartments, loggedInUser.userRole]);

  const loadData = () => {
    const user = JSON.parse(localStorage.getItem("loggedInUser") || "{}");
    setLoggedInUser(user);
  };

  const saveRecentReport = (name: string, type: string) => {
    const newReport: ReportFile = {
      id: `report_${Date.now()}`,
      name: name,
      date: new Date().toLocaleDateString(),
      type: type,
    };

    const reports = [newReport, ...recentReports.slice(0, 3)];
    setRecentReports(reports);
    localStorage.setItem("recentReports", JSON.stringify(reports));
  };

  const handleViewReport = async (reportType: string) => {
    const params = {
      employeeEmail:
        loggedInUser.userRole !== "admin"
          ? loggedInUser.email // Students/Teachers see ONLY their own data
          : selectedEmployee !== "all"
            ? selectedEmployee
            : undefined,
      department: selectedDepartment || undefined,
      startDate: dateRange?.[0]
        ? dayjs(dateRange[0]).format("YYYY-MM-DD")
        : undefined,
      endDate: dateRange?.[1]
        ? dayjs(dateRange[1]).format("YYYY-MM-DD")
        : undefined,
    };

    try {
      switch (reportType) {
        case "attendance":
          await dispatch(fetchAttendanceReport(params)).unwrap();
          setAttendanceModal(true);
          break;
        case "productivity":
          await dispatch(fetchProductivityReport(params)).unwrap();
          setProductivityModal(true);
          break;
      }
    } catch (err) {
      console.error("Error fetching report:", err);
    }
  };

  const getFilteredAttendance = () => {
    let data = attendanceRecords.map((record) => ({
      id: record._id,
      name: record.employeeId?.name || "N/A",
      email: record.employeeId?.email || "N/A",
      role: record.employeeId?.specificRole || "N/A",
      date: record.date,
      checkIn: record.checkIn,
      checkOut: record.checkOut,
      workingTime: record.workingTime,
      status: record.status,
      workingHours: record.workingHours || 0,
    }));

    if (searchText) {
      data = data.filter((r) =>
        r.name.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    return data;
  };

  const getFilteredProductivity = () => {
    let data = productivityRecords.map((record) => ({
      name: record.name,
      email: record.email || "N/A",
      role: record.role || record.specificRole || "N/A",
      totalDays: record.totalDays || 0,
      presentDays: record.presentDays || 0,
      absentDays: record.absentDays || 0,
      attendanceRate: record.attendanceRate || 0,
      avgHoursPerDay: record.avgHoursPerDay || "0",
    }));

    if (searchText) {
      data = data.filter((r) =>
        r.name.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    return data;
  };

  const getFilteredReportEmployees = () => {
    let filteredEmps = employees;

    if (selectedDepartment && selectedDepartment !== null) {
      filteredEmps = filteredEmps.filter(
        (e) => e.specificRole === selectedDepartment
      );
    }

    if (reportEmployeeSearch) {
      filteredEmps = filteredEmps.filter((e) =>
        e.name.toLowerCase().includes(reportEmployeeSearch.toLowerCase())
      );
    }

    return filteredEmps;
  };

  const handleGenerateReport = async () => {
    if (!selectedReportType || !reportFormat) {
      message.error("Please select report type and format!");
      return;
    }

    const params = {
      reportType: selectedReportType,
      format: reportFormat,
      employeeEmail:
        loggedInUser.userRole !== "admin"
          ? loggedInUser.email // Force student/teacher to their own email
          : selectedReportEmployee !== "all"
            ? selectedReportEmployee
            : undefined,
      department: selectedDepartment || undefined,
      startDate: dateRange?.[0]
        ? dayjs(dateRange[0]).format("YYYY-MM-DD")
        : undefined,
      endDate: dateRange?.[1]
        ? dayjs(dateRange[1]).format("YYYY-MM-DD")
        : undefined,
    };

    try {
      await dispatch(exportReport(params)).unwrap();
      saveRecentReport(
        `${selectedReportType.replace(/ /g, "_")}_${Date.now()}.${reportFormat}`,
        selectedReportType
      );
      message.success("Report generated and downloaded successfully!");
    } catch (err) {
      console.error("Error generating report:", err);
    }
  };

  const attendanceColumns = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
    },
    // Only show email and role for admin
    ...(loggedInUser.userRole === "admin"
      ? [
          {
            title: "Email",
            dataIndex: "email",
            key: "email",
          },
          {
            title: "Role",
            dataIndex: "role",
            key: "role",
          },
        ]
      : []),
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
      render: (date: string) => dayjs(date).format("YYYY-MM-DD"),
    },
    {
      title: "Check In",
      dataIndex: "checkIn",
      key: "checkIn",
      render: (time: string) => (time ? dayjs(time).format("hh:mm A") : "N/A"),
    },

    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={status?.toLowerCase() === "present" ? "green" : "red"}>
          {status ? status.toUpperCase() : "N/A"}
        </Tag>
      ),
    },
  ];

  const productivityColumns = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
    },
    // Only show email and role for admin
    ...(loggedInUser.userRole === "admin"
      ? [
          {
            title: "Email",
            dataIndex: "email",
            key: "email",
          },
          {
            title: "Role",
            dataIndex: "role",
            key: "role",
          },
        ]
      : []),
    {
      title: "Total Days",
      dataIndex: "totalDays",
      key: "totalDays",
    },
    {
      title: "Present",
      dataIndex: "presentDays",
      key: "presentDays",
      render: (days: number) => <Tag color="green">{days}</Tag>,
    },
    {
      title: "Absent",
      dataIndex: "absentDays",
      key: "absentDays",
      render: (days: number) => <Tag color="red">{days}</Tag>,
    },
    {
      title: "Attendance Rate",
      dataIndex: "attendanceRate",
      key: "attendanceRate",
      render: (rate: number) => `${rate}%`,
    },
  ];

  const cards = [
    {
      icon: <CalendarOutlined style={{ fontSize: 32, color: "#10b981" }} />,
      title: "Attendance Report",
      buttonText: "View",
      onClick: () => handleViewReport("attendance"),
      // Students and Teachers can see their own attendance
    },
    {
      icon: <RiseOutlined style={{ fontSize: 32, color: "#10b981" }} />,
      title: "Productivity Report",
      buttonText: "View",
      onClick: () => handleViewReport("productivity"),
      // Admin only - students/teachers see their own via attendance
    },
  ];

  return (
    <Spin spinning={loading || exportLoading}>
      <Row gutter={[16, 16]} justify="start">
        {cards.map((card, index) => (
          <Col key={index} xs={24} sm={12} md={12} lg={12}>
            <Card
              variant="outlined"
              style={{ textAlign: "center" }}
              styles={{ body: { padding: 24 } }}
            >
              {card.icon}
              <Text strong style={{ display: "block", marginTop: 12 }}>
                {card.title}
              </Text>
              <Button
                onClick={card.onClick}
                style={{
                  marginTop: 16,
                  backgroundColor: "#10b981",
                  borderRadius: "20px",
                  borderColor: "#10b981",
                  color: "white",
                  width: "150px",
                }}
              >
                {card.buttonText}
              </Button>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={14}>
          <Card style={{ borderRadius: "12px", marginBottom: "16px" }}>
            <Row align="middle" style={{ marginBottom: 12 }}>
              <CalendarOutlined style={{ fontSize: 20, color: "#10b981" }} />
              <Text strong style={{ marginLeft: 8 }}>
                Select Report Type
              </Text>
            </Row>
            <Divider />
            <Row gutter={[16, 16]}>
              {loggedInUser.userRole === "admin" && (
                <Col xs={24}>
                  <Text style={{ display: "block", marginBottom: 8 }}>
                    Select Teacher/Student
                  </Text>
                  <Select
                    placeholder="All Teachers & Students"
                    style={{ width: "100%", borderRadius: 8 }}
                    value={selectedReportEmployee}
                    onChange={setSelectedReportEmployee}
                    showSearch
                    filterOption={(input, option) => {
                      const label = option?.label || option?.children;
                      const labelStr = Array.isArray(label)
                        ? label.join(" ")
                        : String(label || "");
                      return labelStr
                        .toLowerCase()
                        .includes(input.toLowerCase());
                    }}
                  >
                    <Option value="all">All Teachers & Students</Option>
                    {getFilteredReportEmployees().map((emp) => (
                      <Option key={emp.email} value={emp.email}>
                        {emp.name} - {emp.specificRole}
                      </Option>
                    ))}
                  </Select>
                </Col>
              )}
              <Col xs={24} sm={loggedInUser.userRole === "admin" ? 12 : 24}>
                <Select
                  placeholder="Report Rules"
                  style={{ width: "100%", borderRadius: 8 }}
                  value={selectedReportType}
                  onChange={setSelectedReportType}
                >
                  <Option value="Attendance Report">Attendance Report</Option>
                  <Option value="Productivity Report">
                    Productivity Report
                  </Option>
                </Select>
              </Col>
            </Row>
          </Card>

          <Card style={{ borderRadius: "12px" }}>
            <Row align="middle" style={{ marginBottom: 12 }}>
              <FileTextOutlined style={{ fontSize: 20, color: "#10b981" }} />
              <Text strong style={{ marginLeft: 8 }}>
                Report Builder
              </Text>
            </Row>
            <Divider />
            <Row gutter={[16, 16]}>
              {loggedInUser.userRole === "admin" && (
                <Col xs={24}>
                  <Text style={{ display: "block", marginBottom: 8 }}>
                    Select{" "}
                    {loggedInUser.userRole === "admin" ? "Teacher/Student" : ""}
                  </Text>
                  <Select
                    placeholder="All Teachers & Students"
                    style={{ width: "100%", borderRadius: 8 }}
                    value={selectedReportEmployee}
                    onChange={setSelectedReportEmployee}
                    showSearch
                    filterOption={(input, option) => {
                      const label = option?.label || option?.children;
                      const labelStr = Array.isArray(label)
                        ? label.join(" ")
                        : String(label || "");
                      return labelStr
                        .toLowerCase()
                        .includes(input.toLowerCase());
                    }}
                  >
                    <Option value="all">All Teachers & Students</Option>
                    {getFilteredReportEmployees().map((emp) => (
                      <Option key={emp.email} value={emp.email}>
                        {emp.name} - {emp.specificRole}
                      </Option>
                    ))}
                  </Select>
                </Col>
              )}
              <Col xs={24}>
                <Text style={{ display: "block", marginBottom: 8 }}>
                  Date Range
                </Text>
                <RangePicker
                  style={{ width: "100%" }}
                  value={dateRange}
                  onChange={setDateRange}
                />
              </Col>
              <Col xs={24}>
                <Select
                  placeholder="Report Format"
                  style={{ width: "100%", borderRadius: 8 }}
                  value={reportFormat}
                  onChange={setReportFormat}
                >
                  <Option value="pdf">PDF</Option>
                  <Option value="csv">CSV</Option>
                </Select>
              </Col>
            </Row>
            <Row justify="center" style={{ marginTop: 24 }}>
              <Button
                onClick={handleGenerateReport}
                loading={exportLoading}
                style={{
                  backgroundColor: "#10b981",
                  borderColor: "#10b981",
                  borderRadius: "20px",
                  color: "white",
                  width: "180px",
                }}
              >
                Generate Report
              </Button>
            </Row>
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card style={{ borderRadius: "12px" }}>
            <Text strong style={{ fontSize: 16 }}>
              Recent Reports
            </Text>
            <div style={{ marginTop: 16 }}>
              {recentReports.length > 0 ? (
                recentReports.map((file, i) => (
                  <Row
                    key={i}
                    justify="space-between"
                    align="middle"
                    style={{
                      padding: "10px 0",
                      borderBottom:
                        i < recentReports.length - 1 ? "1px solid #f0f0f0" : "",
                    }}
                  >
                    <Row align="middle">
                      <FileTextOutlined
                        style={{
                          fontSize: 20,
                          marginRight: 8,
                          color: "#10b981",
                        }}
                      />
                      <div>
                        <Text>{file.name}</Text>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {file.date} - {file.type}
                        </Text>
                      </div>
                    </Row>
                    <Button
                      type="text"
                      icon={
                        <DownloadOutlined
                          style={{ fontSize: 18, color: "#10b981" }}
                        />
                      }
                      style={{ padding: 0 }}
                    />
                  </Row>
                ))
              ) : (
                <Text type="secondary">No recent reports</Text>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      <Modal
        title="Attendance Report"
        open={attendanceModal}
        onCancel={() => {
          setAttendanceModal(false);
          setSearchText("");
          dispatch(clearReports());
        }}
        footer={null}
        width={1000}
      >
        {loggedInUser.userRole === "admin" && (
          <Space style={{ marginBottom: 16, width: "100%" }}>
            <Input
              placeholder="Search by name..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ width: 300 }}
            />
          </Space>
        )}
        <Table
          columns={attendanceColumns}
          dataSource={getFilteredAttendance()}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          scroll={{ x: 800 }}
        />
      </Modal>

      <Modal
        title="Productivity Report"
        open={productivityModal}
        onCancel={() => {
          setProductivityModal(false);
          setSearchText("");
          dispatch(clearReports());
        }}
        footer={null}
        width={1100}
      >
        {loggedInUser.userRole === "admin" && (
          <Space style={{ marginBottom: 16, width: "100%" }}>
            <Input
              placeholder="Search by name..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ width: 300 }}
            />
          </Space>
        )}
        <Table
          columns={productivityColumns}
          dataSource={getFilteredProductivity()}
          rowKey="name"
          pagination={{ pageSize: 10 }}
          scroll={{ x: 900 }}
        />
      </Modal>
    </Spin>
  );
}
