import React, { useState, useEffect } from "react";
import {
  Card,
  Row,
  Col,
  Button,
  Typography,
  Modal,
  Table,
  Tag,
  Space,
  App,
} from "antd";
import {
  UserOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  DownloadOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import axios from "axios";

const { Title, Text } = Typography;

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

interface UserData {
  name: string;
  userRole: string;
  specificRole: string;
  class?: string;
  section?: string;
}

interface AttendanceRecord {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    specificRole: string;
    class?: string;
    section?: string;
  };
  date: string;
  markedAt: string;
  status: string;
}

interface Teacher {
  _id: string;
  name: string;
  email: string;
  department: string;
  education: string;
  yearsOfExperience: number;
}

interface Student {
  _id: string;
  name: string;
  email: string;
  class: string;
  section: string;
  rollNumber: string;
}

interface DashboardStats {
  totalTeachers: number;
  totalStudents: number;
  presentToday: number;
  absentees: number;
}

interface WeeklyData {
  day: string;
  present: number;
  absent: number;
}

export default function AttendanceDashboard() {
  const { message } = App.useApp();
  const [userData, setUserData] = useState<UserData>({
    name: "User",
    userRole: "student",
    specificRole: "Student",
  });

  const [hasMarkedToday, setHasMarkedToday] = useState(false);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    totalTeachers: 0,
    totalStudents: 0,
    presentToday: 0,
    absentees: 0,
  });
  const [weeklyAttendance, setWeeklyAttendance] = useState<WeeklyData[]>([]);
  const [allTeachers, setAllTeachers] = useState<Teacher[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<
    AttendanceRecord[]
  >([]);

  const [isTeachersModalVisible, setIsTeachersModalVisible] = useState(false);
  const [isStudentsModalVisible, setIsStudentsModalVisible] = useState(false);
  const [isAttendanceModalVisible, setIsAttendanceModalVisible] =
    useState(false);

  const [markLoading, setMarkLoading] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [csvLoading, setCsvLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const axiosInstance = axios.create({
    baseURL: API_URL,
    headers: { "Content-Type": "application/json" },
  });

  axiosInstance.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const loggedInUserStr = localStorage.getItem("loggedInUser");
      if (loggedInUserStr) {
        const currentUser = JSON.parse(loggedInUserStr);
        setUserData({
          name: currentUser.name || "User",
          userRole: currentUser.userRole || "student",
          specificRole: currentUser.specificRole || "Student",
          class: currentUser.class,
          section: currentUser.section,
        });

        await loadDashboardStats();
        await loadWeeklyAttendance();

        if (
          currentUser.userRole === "teacher" ||
          currentUser.userRole === "student"
        ) {
          await loadAttendanceStatus();
        }

        if (currentUser.userRole === "admin") {
          await loadTeachers();
          await loadStudents();
        }
      }
    } catch (error) {
      console.error("Load data error:", error);
    }
  };

  const loadDashboardStats = async () => {
    try {
      // First try to get counts from users endpoint
      let teacherCount = 0;
      let studentCount = 0;

      const countsResponse = await axiosInstance.get("/users/count");
      if (countsResponse.data.success) {
        teacherCount = countsResponse.data.data.teachers || 0;
        studentCount = countsResponse.data.data.students || 0;

        setDashboardStats((prev) => ({
          ...prev,
          totalTeachers: teacherCount,
          totalStudents: studentCount,
        }));
      }

      // Calculate total users from fresh data
      const totalUsers = teacherCount + studentCount;

      // Then try to get attendance stats from multiple possible endpoints
      try {
        const statsResponse = await axiosInstance.get("/dashboard/stats");
        if (statsResponse.data.success) {
          const data = statsResponse.data.data;
          setDashboardStats((prev) => ({
            ...prev,
            presentToday: data.presentToday || data.present || 0,
            absentees: data.absentees || data.absent || 0,
          }));
        }
      } catch (statsError) {
        // Try alternative attendance endpoint
        try {
          const attendanceResponse = await axiosInstance.get(
            "/attendance/stats/today"
          );
          if (attendanceResponse.data.success) {
            const data = attendanceResponse.data.data;
            setDashboardStats((prev) => ({
              ...prev,
              presentToday:
                data.presentToday || data.present || data.totalPresent || 0,
              absentees: data.absentees || data.absent || data.totalAbsent || 0,
            }));
          }
        } catch (attendanceError) {
          // Try getting today's attendance records and count them
          try {
            const recordsResponse =
              await axiosInstance.get("/attendance/today");
            if (recordsResponse.data.success) {
              const records =
                recordsResponse.data.data.attendance ||
                recordsResponse.data.data ||
                [];
              const presentCount = records.filter(
                (r: any) => r.status === "Present"
              ).length;
              // Use the fresh totalUsers count, not state
              setDashboardStats((prev) => ({
                ...prev,
                presentToday: presentCount,
                absentees: totalUsers - presentCount,
              }));
            }
          } catch (recordsError) {
            console.error("All attendance stats endpoints failed");
          }
        }
      }
    } catch (error: any) {
      console.error("Load stats error:", error);
    }
  };

  const loadWeeklyAttendance = async () => {
    try {
      const response = await axiosInstance.get("/attendance/weekly");
      if (response.data.success) {
        setWeeklyAttendance(response.data.data);
      }
    } catch (error: any) {
      console.error("Load weekly attendance error:", error);
      // Try alternative endpoint
      try {
        const altResponse = await axiosInstance.get("/attendance/stats/weekly");
        if (altResponse.data.success) {
          setWeeklyAttendance(altResponse.data.data);
        }
      } catch (err) {
        console.error("Load weekly attendance alternative error:", err);
        // Set default/mock data for testing if both APIs fail
        setWeeklyAttendance([
          { day: "Mon", present: 0, absent: 0 },
          { day: "Tue", present: 0, absent: 0 },
          { day: "Wed", present: 0, absent: 0 },
          { day: "Thu", present: 0, absent: 0 },
          { day: "Fri", present: 0, absent: 0 },
          { day: "Sat", present: 0, absent: 0 },
          { day: "Sun", present: 0, absent: 0 },
        ]);
      }
    }
  };

  const loadTeachers = async () => {
    try {
      const response = await axiosInstance.get("/users/teachers");
      if (response.data.success) {
        setAllTeachers(response.data.data.teachers);
      }
    } catch (error: any) {
      console.error("Load teachers error:", error);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await axiosInstance.get("/users/students");
      if (response.data.success) {
        setAllStudents(response.data.data.students);
      }
    } catch (error: any) {
      console.error("Load students error:", error);
    }
  };

  const loadAttendanceStatus = async () => {
    try {
      const response = await axiosInstance.get("/attendance/today-status");
      if (response.data.success) {
        setHasMarkedToday(response.data.data.hasMarkedToday);
      }
    } catch (error: any) {
      console.error("Load attendance status error:", error);
    }
  };

  const handleMarkAttendance = async () => {
    if (userData.userRole !== "teacher" && userData.userRole !== "student") {
      message.error("Only teachers and students can mark attendance!");
      return;
    }

    if (hasMarkedToday) {
      message.warning("You have already marked attendance for today!");
      return;
    }

    try {
      setMarkLoading(true);
      const response = await axiosInstance.post("/attendance/mark");

      if (response.data.success) {
        setHasMarkedToday(true);
        message.success("Attendance marked successfully!");
        await loadDashboardStats();
      }
    } catch (error: any) {
      console.error("Mark attendance error:", error);
      message.error(
        error.response?.data?.message || "Failed to mark attendance"
      );
    } finally {
      setMarkLoading(false);
    }
  };

  const handleViewAttendance = async () => {
    try {
      setAttendanceLoading(true);
      const response = await axiosInstance.get("/attendance/list");

      if (response.data.success) {
        setAttendanceRecords(response.data.data.attendance);
        setIsAttendanceModalVisible(true);
      }
    } catch (error: any) {
      console.error("Load attendance error:", error);
      message.error(
        error.response?.data?.message || "Failed to load attendance"
      );
    } finally {
      setAttendanceLoading(false);
    }
  };

  const exportToCSV = async () => {
    try {
      setCsvLoading(true);
      const response = await axiosInstance.get("/attendance/export-csv", {
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "text/csv;charset=utf-8;",
      });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `attendance_${new Date().toISOString().split("T")[0]}.csv`
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      message.success("Attendance exported successfully!");
    } catch (error: any) {
      console.error("Export error:", error);
      message.error("Failed to export attendance");
    } finally {
      setCsvLoading(false);
    }
  };

  const teacherColumns = [
    { title: "Name", dataIndex: "name", key: "name" },
    { title: "Email", dataIndex: "email", key: "email" },
    { title: "Department", dataIndex: "department", key: "department" },
    { title: "Education", dataIndex: "education", key: "education" },
    {
      title: "Experience",
      dataIndex: "yearsOfExperience",
      key: "yearsOfExperience",
      render: (years: number) => `${years} years`,
    },
  ];

  const studentColumns = [
    { title: "Name", dataIndex: "name", key: "name" },
    { title: "Email", dataIndex: "email", key: "email" },
    { title: "Class", dataIndex: "class", key: "class" },
    { title: "Section", dataIndex: "section", key: "section" },
    { title: "Roll Number", dataIndex: "rollNumber", key: "rollNumber" },
  ];

  const attendanceColumns = [
    {
      title: "Name",
      dataIndex: ["userId", "name"],
      key: "name",
      fixed: "left" as const,
    },
    {
      title: userData.userRole === "admin" ? "Role" : null,
      dataIndex: ["userId", "specificRole"],
      key: "role",
      render: (role: string, record: AttendanceRecord) => {
        if (userData.userRole !== "admin") return null;
        return (
          <Tag color={record.userId?.class ? "blue" : "green"}>
            {record.userId?.class ? `${role} - ${record.userId.class}` : role}
          </Tag>
        );
      },
    },
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
      render: (date: string) => new Date(date).toLocaleDateString(),
    },
    {
      title: "Marked At",
      dataIndex: "markedAt",
      key: "markedAt",
      render: (time: string) => new Date(time).toLocaleTimeString(),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={status === "Present" ? "green" : "red"}>
          {status.toUpperCase()}
        </Tag>
      ),
    },
  ].filter((col) => col.title !== null);

  return (
    <div style={{ padding: "20px", background: "#f0f2f5", minHeight: "100vh" }}>
      {/* Stats Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: "24px" }}>
        {/* Total Teachers Card - visible to ALL roles */}
        <Col xs={24} sm={12} lg={userData.userRole === "admin" ? 6 : 6}>
          <Card
            bordered={false}
            style={{
              borderRadius: "16px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
              cursor: userData.userRole === "admin" ? "pointer" : "default",
            }}
            onClick={() => {
              if (userData.userRole === "admin") {
                setIsTeachersModalVisible(true);
              }
            }}
            hoverable={userData.userRole === "admin"}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <div>
                <Text
                  style={{
                    color: "#6b7280",
                    fontSize: "14px",
                    fontWeight: 500,
                  }}
                >
                  Total Teachers
                </Text>
                <Title level={2} style={{ margin: "8px 0", color: "#111827" }}>
                  {dashboardStats.totalTeachers}
                </Title>
                <Text style={{ color: "#6b7280", fontSize: "12px" }}>
                  All departments
                </Text>
              </div>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  background: "#e6f7ff",
                  borderRadius: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <UserOutlined style={{ fontSize: "24px", color: "#1890ff" }} />
              </div>
            </div>
          </Card>
        </Col>

        {/* Total Students Card - visible to ALL roles */}
        <Col xs={24} sm={12} lg={userData.userRole === "admin" ? 6 : 6}>
          <Card
            bordered={false}
            style={{
              borderRadius: "16px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
              cursor: userData.userRole === "admin" ? "pointer" : "default",
            }}
            onClick={() => {
              if (userData.userRole === "admin") {
                setIsStudentsModalVisible(true);
              }
            }}
            hoverable={userData.userRole === "admin"}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <div>
                <Text
                  style={{
                    color: "#6b7280",
                    fontSize: "14px",
                    fontWeight: 500,
                  }}
                >
                  Total Students
                </Text>
                <Title level={2} style={{ margin: "8px 0", color: "#111827" }}>
                  {dashboardStats.totalStudents}
                </Title>
                <Text style={{ color: "#6b7280", fontSize: "12px" }}>
                  All classes
                </Text>
              </div>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  background: "#f6ffed",
                  borderRadius: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <UserOutlined style={{ fontSize: "24px", color: "#52c41a" }} />
              </div>
            </div>
          </Card>
        </Col>

        {/* Present Today Card - visible to ALL roles */}
        <Col xs={24} sm={12} lg={userData.userRole === "admin" ? 6 : 6}>
          <Card
            bordered={false}
            style={{
              borderRadius: "16px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            }}
          >
            <Text
              style={{ color: "#6b7280", fontSize: "14px", fontWeight: 500 }}
            >
              Present Today
            </Text>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <Title level={2} style={{ margin: "8px 0", color: "#111827" }}>
                {dashboardStats.presentToday}
              </Title>
              <CheckCircleOutlined
                style={{ color: "#10b981", fontSize: "24px" }}
              />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <CheckCircleOutlined
                style={{ color: "#10b981", fontSize: "16px" }}
              />
              <Text style={{ color: "#6b7280", fontSize: "13px" }}>
                Marked attendance
              </Text>
            </div>
          </Card>
        </Col>

        {/* Quick Mark Attendance Card (for teachers & students) OR Absentees (for admin) */}
        <Col xs={24} sm={12} lg={6}>
          {userData.userRole === "teacher" ||
          userData.userRole === "student" ? (
            <Card
              bordered={false}
              style={{
                borderRadius: "16px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
              }}
            >
              <Text
                style={{ color: "#6b7280", fontSize: "14px", fontWeight: 500 }}
              >
                {hasMarkedToday ? "Attendance Marked" : "Quick Mark Attendance"}
              </Text>
              <Text
                style={{
                  display: "block",
                  color: "#9ca3af",
                  fontSize: "12px",
                  margin: "8px 0 12px 0",
                }}
              >
                {hasMarkedToday
                  ? "You've marked today"
                  : "Mark your attendance"}
              </Text>
              <Button
                type="primary"
                size="large"
                icon={<CheckCircleOutlined />}
                onClick={handleMarkAttendance}
                disabled={hasMarkedToday}
                loading={markLoading}
                style={{
                  width: "100%",
                  backgroundColor: hasMarkedToday ? "#52c41a" : "#10b981",
                  borderColor: hasMarkedToday ? "#52c41a" : "#10b981",
                  borderRadius: "8px",
                  fontWeight: 600,
                  height: "45px",
                }}
              >
                {hasMarkedToday ? "Already Marked" : "Mark Attendance"}
              </Button>
            </Card>
          ) : (
            <Card
              bordered={false}
              style={{
                borderRadius: "16px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
              }}
            >
              <Text
                style={{ color: "#6b7280", fontSize: "14px", fontWeight: 500 }}
              >
                Absentees
              </Text>
              <div
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <Title level={2} style={{ margin: "8px 0", color: "#111827" }}>
                  {dashboardStats.absentees}
                </Title>
                <CloseCircleOutlined
                  style={{ color: "#ef4444", fontSize: "24px" }}
                />
              </div>
              <div
                style={{ display: "flex", alignItems: "center", gap: "4px" }}
              >
                <CloseCircleOutlined
                  style={{ color: "#ef4444", fontSize: "16px" }}
                />
                <Text style={{ color: "#6b7280", fontSize: "13px" }}>
                  Not marked
                </Text>
              </div>
            </Card>
          )}
        </Col>
      </Row>

      {/* Attendance Trends Chart - visible to ALL roles */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card
            title={
              <Text
                style={{ fontSize: "16px", fontWeight: 600, color: "#111827" }}
              >
                Attendance Trends (Last 7 Days)
              </Text>
            }
            bordered={false}
            style={{
              borderRadius: "16px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
              marginBottom: "16px",
            }}
          >
            {weeklyAttendance && weeklyAttendance.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={weeklyAttendance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="day"
                    stroke="#6b7280"
                    style={{ fontSize: "12px" }}
                  />
                  <YAxis stroke="#6b7280" style={{ fontSize: "12px" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "8px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="present"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ fill: "#10b981", r: 5 }}
                    name="Present"
                    activeDot={{ r: 7 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="absent"
                    stroke="#ef4444"
                    strokeWidth={3}
                    dot={{ fill: "#ef4444", r: 5 }}
                    name="Absent"
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div
                style={{
                  height: "250px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#9ca3af",
                  fontSize: "14px",
                }}
              >
                Loading attendance data...
              </div>
            )}
          </Card>
        </Col>

        {/* Quick Actions Card */}
        <Col xs={24} lg={8}>
          <Card
            title="Quick Actions"
            bordered={false}
            style={{
              borderRadius: "16px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
              marginBottom: "16px",
              minHeight: "350px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Space direction="vertical" size="middle" style={{ width: "100%" }}>
              {(userData.userRole === "teacher" ||
                userData.userRole === "student") && (
                <Button
                  block
                  onClick={handleViewAttendance}
                  loading={attendanceLoading}
                  style={{
                    background: "transparent",
                    backgroundColor: "#D8EEFF",
                    borderRadius: "20px",
                    height: "45px",
                    fontSize: "15px",
                    border: "none",
                  }}
                >
                  View Attendance
                </Button>
              )}

              {userData.userRole === "admin" && (
                <>
                  <Button
                    block
                    icon={<DownloadOutlined />}
                    loading={csvLoading}
                    onClick={exportToCSV}
                    style={{
                      backgroundColor: "#10b981",
                      borderColor: "#10b981",
                      color: "white",
                      borderRadius: "8px",
                      height: "45px",
                      fontSize: "15px",
                    }}
                  >
                    Export CSV
                  </Button>
                  <Button
                    block
                    onClick={handleViewAttendance}
                    loading={attendanceLoading}
                    style={{
                      borderRadius: "8px",
                      height: "45px",
                      fontSize: "15px",
                    }}
                  >
                    View All Attendance
                  </Button>
                </>
              )}
            </Space>
          </Card>
        </Col>
      </Row>

      {/* Teachers Modal */}
      <Modal
        title="All Teachers"
        open={isTeachersModalVisible}
        onCancel={() => setIsTeachersModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setIsTeachersModalVisible(false)}>
            Close
          </Button>,
        ]}
        width={1000}
      >
        <Table
          columns={teacherColumns}
          dataSource={allTeachers}
          rowKey="_id"
          pagination={{ pageSize: 10 }}
          scroll={{ x: 800 }}
        />
      </Modal>

      {/* Students Modal */}
      <Modal
        title="All Students"
        open={isStudentsModalVisible}
        onCancel={() => setIsStudentsModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setIsStudentsModalVisible(false)}>
            Close
          </Button>,
        ]}
        width={1000}
      >
        <Table
          columns={studentColumns}
          dataSource={allStudents}
          rowKey="_id"
          pagination={{ pageSize: 10 }}
          scroll={{ x: 800 }}
        />
      </Modal>

      {/* Attendance Modal */}
      <Modal
        title={
          userData.userRole === "admin"
            ? "Attendance Records - All Users"
            : `Attendance Records - ${userData.name}`
        }
        open={isAttendanceModalVisible}
        onCancel={() => setIsAttendanceModalVisible(false)}
        footer={[
          userData.userRole === "admin" && (
            <Button
              key="export"
              onClick={exportToCSV}
              style={{
                background: "linear-gradient(135deg, #00D4B1, #0066FF)",
                color: "white",
                border: "none",
              }}
            >
              Export to CSV
            </Button>
          ),
          <Button
            key="close"
            onClick={() => setIsAttendanceModalVisible(false)}
          >
            Close
          </Button>,
        ]}
        width={900}
      >
        <Table
          columns={attendanceColumns}
          dataSource={attendanceRecords}
          rowKey="_id"
          pagination={{ pageSize: 10 }}
          scroll={{ x: 700 }}
        />
      </Modal>
    </div>
  );
}
