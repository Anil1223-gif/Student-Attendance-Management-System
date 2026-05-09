import React, { useState, useEffect } from "react";
import {
  Card,
  Button,
  Space,
  Typography,
  Row,
  Col,
  Modal,
  Table,
  App,
  Tag,
  DatePicker,
} from "antd";
import { UserOutlined, CheckCircleOutlined } from "@ant-design/icons";
import TextArea from "antd/es/input/TextArea";
import type { Dayjs } from "dayjs";
import axios from "axios";

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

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

const QuickStatsCards: React.FC = () => {
  const { message } = App.useApp();
  const [userData, setUserData] = useState<UserData>({
    name: "User",
    userRole: "student",
    specificRole: "Student",
  });

  const [hasMarkedToday, setHasMarkedToday] = useState(false);
  const [totalUsers, setTotalUsers] = useState({ teachers: 0, students: 0 });
  const [allTeachers, setAllTeachers] = useState<Teacher[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [isTeachersModalVisible, setIsTeachersModalVisible] = useState(false);
  const [isStudentsModalVisible, setIsStudentsModalVisible] = useState(false);
  const [isAttendanceModalVisible, setIsAttendanceModalVisible] =
    useState(false);
  const [attendanceRecords, setAttendanceRecords] = useState<
    AttendanceRecord[]
  >([]);
  const [isLeaveModalVisible, setIsLeaveModalVisible] = useState(false);
  const [leaveDates, setLeaveDates] = useState<
    [Dayjs | null, Dayjs | null] | null
  >(null);
  const [leaveType, setLeaveType] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const [markLoading, setMarkLoading] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [leaveLoading, setLeaveLoading] = useState(false);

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

        await loadUserCounts();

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

  const loadUserCounts = async () => {
    try {
      const response = await axiosInstance.get("/users/count");
      if (response.data.success) {
        setTotalUsers(response.data.data);
      }
    } catch (error: any) {
      console.error("Load counts error:", error);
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

  const handleLeaveRequest = () => {
    setIsLeaveModalVisible(true);
  };

  const handleLeaveSubmit = async () => {
    if (!leaveDates || !leaveType || !leaveReason) {
      message.error("Please fill all fields!");
      return;
    }

    try {
      setLeaveLoading(true);
      const response = await axiosInstance.post("/leaves/submit", {
        startDate: leaveDates[0]?.toISOString(),
        endDate: leaveDates[1]?.toISOString(),
        leaveType,
        reason: leaveReason,
      });

      if (response.data.success) {
        message.success("Leave request submitted successfully!");
        setIsLeaveModalVisible(false);
        setLeaveDates(null);
        setLeaveType("");
        setLeaveReason("");
      }
    } catch (error: any) {
      console.error("Submit leave error:", error);
      message.error(
        error.response?.data?.message || "Failed to submit leave request"
      );
    } finally {
      setLeaveLoading(false);
    }
  };

  const exportToCSV = async () => {
    try {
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
    <>
      <Row gutter={[24, 16]}>
        {userData.userRole === "admin" && (
          <>
            <Col xs={24} sm={12} lg={8}>
              <Card
                style={{
                  borderRadius: "12px",
                  height: "100%",
                  cursor: "pointer",
                }}
                onClick={() => setIsTeachersModalVisible(true)}
                hoverable
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <div>
                    <Text type="secondary" style={{ fontSize: "14px" }}>
                      Total Teachers
                    </Text>
                    <Title
                      level={2}
                      style={{
                        margin: "8px 0",
                        fontSize: "36px",
                        fontWeight: "bold",
                      }}
                    >
                      {totalUsers.teachers}
                    </Title>
                    <Text type="secondary" style={{ fontSize: "12px" }}>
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
                    <UserOutlined
                      style={{ fontSize: "24px", color: "#1890ff" }}
                    />
                  </div>
                </div>
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={8}>
              <Card
                style={{
                  borderRadius: "12px",
                  height: "100%",
                  cursor: "pointer",
                }}
                onClick={() => setIsStudentsModalVisible(true)}
                hoverable
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <div>
                    <Text type="secondary" style={{ fontSize: "14px" }}>
                      Total Students
                    </Text>
                    <Title
                      level={2}
                      style={{
                        margin: "8px 0",
                        fontSize: "36px",
                        fontWeight: "bold",
                      }}
                    >
                      {totalUsers.students}
                    </Title>
                    <Text type="secondary" style={{ fontSize: "12px" }}>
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
                    <UserOutlined
                      style={{ fontSize: "24px", color: "#52c41a" }}
                    />
                  </div>
                </div>
              </Card>
            </Col>
          </>
        )}

        <Col xs={24} sm={12} lg={userData.userRole === "admin" ? 8 : 12}>
          <Card style={{ borderRadius: "12px", height: "100%" }}>
            <Title level={4} style={{ margin: "0 0 12px 0" }}>
              Welcome back,
              <br />
              {userData.name}!
            </Title>
            {(userData.userRole === "teacher" ||
              userData.userRole === "student") && (
              <>
                <Text
                  type="secondary"
                  style={{
                    display: "block",
                    fontSize: "13px",
                    marginBottom: "4px",
                  }}
                >
                  Role: {userData.specificRole}
                </Text>
                {userData.class && (
                  <Text
                    type="secondary"
                    style={{
                      display: "block",
                      fontSize: "13px",
                      marginBottom: "4px",
                    }}
                  >
                    Class: {userData.class} - Section {userData.section}
                  </Text>
                )}
                {hasMarkedToday && (
                  <Tag color="green" style={{ marginTop: "8px" }}>
                    Attendance Marked Today ✓
                  </Tag>
                )}
              </>
            )}
            {userData.userRole === "admin" && (
              <Text
                type="secondary"
                style={{ display: "block", fontSize: "13px", marginTop: "8px" }}
              >
                Role: Administrator
              </Text>
            )}
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={userData.userRole === "admin" ? 12 : 12}>
          <Card
            title="Quick Actions"
            style={{ borderRadius: "12px", height: "100%" }}
          >
            <Space
              direction="vertical"
              size="small"
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "center",
              }}
            >
              {(userData.userRole === "teacher" ||
                userData.userRole === "student") && (
                <Space
                  direction="horizontal"
                  size="small"
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  <Button
                    type="primary"
                    icon={<CheckCircleOutlined />}
                    onClick={handleMarkAttendance}
                    disabled={hasMarkedToday}
                    loading={markLoading}
                    style={{
                      flex: 1,
                      border: "none",
                      borderRadius: "20px",
                      backgroundColor: hasMarkedToday ? "#52c41a" : "#10b981",
                      borderColor: hasMarkedToday ? "#52c41a" : "#10b981",
                      height: "45px",
                      fontSize: "15px",
                      color: "white",
                    }}
                  >
                    {hasMarkedToday ? "Marked" : "Mark Attendance"}
                  </Button>
                  <Button
                    block
                    onClick={handleViewAttendance}
                    loading={attendanceLoading}
                    style={{
                      width: "100%",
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
                  {/* <Button
                    onClick={handleLeaveRequest}
                    style={{
                      flex: 1,
                      height: "45px",
                      fontSize: "15px",
                      borderRadius: "20px",
                      backgroundColor: "#E9ECEF",
                      border: "none",
                    }}
                  >
                    Request Leave
                  </Button> */}
                </Space>
              )}
            </Space>
          </Card>
        </Col>
      </Row>

      {/* Leave Modal */}
      <Modal
        title="Request Leave"
        open={isLeaveModalVisible}
        onCancel={() => {
          setIsLeaveModalVisible(false);
          setLeaveDates(null);
          setLeaveType("");
          setLeaveReason("");
        }}
        onOk={handleLeaveSubmit}
        confirmLoading={leaveLoading}
        okText="Submit Request"
        okButtonProps={{
          style: {
            background: "linear-gradient(135deg, #00D4B1, #0066FF)",
            border: "none",
          },
        }}
      >
        <Space
          direction="vertical"
          size="middle"
          style={{ width: "100%", marginTop: "20px" }}
        >
          <div>
            <Text strong>Leave Duration</Text>
            <RangePicker
              style={{ width: "100%", marginTop: "8px" }}
              onChange={(dates) =>
                setLeaveDates(dates as [Dayjs | null, Dayjs | null] | null)
              }
            />
          </div>
          <div>
            <Text strong>Leave Type</Text>
            <select
              style={{
                width: "100%",
                marginTop: "8px",
                padding: "8px",
                borderRadius: "4px",
                border: "1px solid #d9d9d9",
              }}
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
            >
              <option value="">Select leave type</option>
              <option value="sick">Sick Leave</option>
              <option value="casual">Casual Leave</option>
              <option value="annual">Annual Leave</option>
              <option value="emergency">Emergency Leave</option>
            </select>
          </div>
          <div>
            <Text strong>Reason</Text>
            <TextArea
              rows={4}
              placeholder="Enter reason for leave"
              style={{ marginTop: "8px" }}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
            />
          </div>
        </Space>
      </Modal>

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
          </Button>,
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
    </>
  );
};

export default QuickStatsCards;
