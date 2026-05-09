import { useState, useEffect } from "react";
import {
  Form,
  Input,
  Button,
  Card,
  Typography,
  Select,
  App,
  message,
  Upload,
  Modal,
  Radio,
  InputNumber,
  Row,
  Col,
  Avatar,
} from "antd";
import {
  UserOutlined,
  LockOutlined,
  MailOutlined,
  TeamOutlined,
  BankOutlined,
  EnvironmentOutlined,
  GlobalOutlined,
  DollarOutlined,
  BookOutlined,
  SafetyOutlined,
  TrophyOutlined,
  CalendarOutlined,
  CameraOutlined,
  IdcardOutlined,
} from "@ant-design/icons";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import {
  registerAdmin,
  registerTeacher,
  registerStudent,
} from "../redux/slices/authSlice";
import { AppDispatch, RootState } from "../redux/store";
import axios from "axios";

const { Title, Text } = Typography;
const { Option } = Select;

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

// Admin roles for school
const adminRoles = [
  "Principal",
  "Vice Principal",
  "Academic Coordinator",
  "Administrative Officer",
  "Exam Controller",
];

// Teacher departments/subjects
const teacherDepartments = [
  "Mathematics",
  "Science",
  "English",
  "Social Studies",
  "Computer Science",
  "Arts",
  "Physical Education",
];

// Education levels
const educationLevels = [
  "Bachelor's Degree",
  "Master's Degree",
  "PhD",
  "Diploma",
  "Other",
];

// Student classes
const studentClasses = [
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10",
  "Class 11",
  "Class 12",
];

// Student sections
const studentSections = ["A", "B", "C", "D", "E"];

// Blood groups
const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Timezones
const timezones = [
  "UTC-12:00",
  "UTC-11:00",
  "UTC-10:00",
  "UTC-09:00",
  "UTC-08:00 (PST)",
  "UTC-07:00 (MST)",
  "UTC-06:00 (CST)",
  "UTC-05:00 (EST)",
  "UTC-04:00",
  "UTC-03:00",
  "UTC-02:00",
  "UTC-01:00",
  "UTC+00:00 (GMT)",
  "UTC+01:00",
  "UTC+02:00",
  "UTC+03:00",
  "UTC+04:00",
  "UTC+05:00 (PKT)",
  "UTC+05:30 (IST)",
  "UTC+06:00",
  "UTC+07:00",
  "UTC+08:00",
  "UTC+09:00",
  "UTC+10:00",
  "UTC+11:00",
  "UTC+12:00",
];

// Currency options
const currencies = [
  { symbol: "$", name: "USD - US Dollar" },
  { symbol: "€", name: "EUR - Euro" },
  { symbol: "£", name: "GBP - British Pound" },
  { symbol: "¥", name: "JPY - Japanese Yen" },
  { symbol: "₹", name: "INR - Indian Rupee" },
  { symbol: "₨", name: "PKR - Pakistani Rupee" },
];

interface RegisterFormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  userRole: string;
  specificRole?: string;
  customRole?: string;
  schoolName?: string;
  schoolEmail?: string;
  schoolAddress?: string;
  timezone?: string;
  // Teacher fields
  education?: string;
  yearsOfExperience?: number;
  department?: string;
  customDepartment?: string;
  salary?: number;
  currency?: string;
  // Student fields
  class?: string;
  section?: string;
  rollNumber?: string;
  dateOfBirth?: string;
  bloodGroup?: string;
  parentName?: string;
  parentPhone?: string;
  parentEmail?: string;
  admissionDate?: string;
  profileImage?: string;
}

interface AdminAccessModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: (email: string, password: string) => void;
  loading: boolean;
}

const AdminAccessModal = ({
  visible,
  onCancel,
  onSuccess,
  loading,
}: AdminAccessModalProps) => {
  const [form] = Form.useForm();

  const handleVerify = async (values: {
    adminEmail: string;
    adminPassword: string;
  }) => {
    onSuccess(values.adminEmail, values.adminPassword);
  };

  return (
    <Modal
      open={visible}
      onCancel={onCancel}
      footer={null}
      centered
      width={400}
      closable={false}
      maskClosable={false}
    >
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div
          style={{
            width: 60,
            height: 60,
            background: "linear-gradient(135deg, #0066FF, #00D4B1)",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
          }}
        >
          <LockOutlined style={{ fontSize: 30, color: "white" }} />
        </div>
        <Title level={4} style={{ margin: 0 }}>
          Admin Verification Required
        </Title>
        <Text type="secondary" style={{ display: "block", marginTop: 8 }}>
          Please verify your admin credentials to access the registration page
        </Text>
      </div>

      <Form form={form} onFinish={handleVerify} layout="vertical">
        <Form.Item
          name="adminEmail"
          label="Admin Email"
          rules={[
            { required: true, message: "Please enter your admin email!" },
            { type: "email", message: "Please enter a valid email!" },
          ]}
        >
          <Input
            prefix={<MailOutlined />}
            placeholder="Enter your admin email"
            size="large"
          />
        </Form.Item>

        <Form.Item
          name="adminPassword"
          label="Admin Password"
          rules={[
            { required: true, message: "Please enter your admin password!" },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder="Enter your admin password"
            size="large"
          />
        </Form.Item>

        <Form.Item>
          <Button
            htmlType="submit"
            loading={loading}
            block
            size="large"
            style={{
              background: "linear-gradient(135deg, #00D4B1, #0066FF)",
              color: "white",
              border: "none",
              fontWeight: 500,
            }}
          >
            Verify & Continue
          </Button>
        </Form.Item>

        <div style={{ textAlign: "center", marginTop: 16 }}>
          <Text type="secondary">
            Don't have an account?{" "}
            <Text type="secondary" style={{ fontWeight: 500 }}>
              Contact your administrator
            </Text>
          </Text>
        </div>
      </Form>
    </Modal>
  );
};

export default function Register() {
  const { message } = App.useApp();
  const dispatch = useDispatch<AppDispatch>();
  const { loading: authLoading, error } = useSelector(
    (state: RootState) => state.auth
  );
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const [userRole, setUserRole] = useState<string>("");
  const [showCustomRole, setShowCustomRole] = useState(false);
  const [showCustomDepartment, setShowCustomDepartment] = useState(false);
  const [profileImage, setProfileImage] = useState<string>("");
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [isFirstTimeAdmin, setIsFirstTimeAdmin] = useState(false);
  const [accessGranted, setAccessGranted] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState<string>("$");
  const [adminCredentials, setAdminCredentials] = useState<{
    email: string;
    password: string;
  } | null>(null);
  const [verifyingAdmin, setVerifyingAdmin] = useState(false);
  const [checkingSystem, setCheckingSystem] = useState(true);

  // Check if any admin exists in the system on page load
  useEffect(() => {
    const checkMainAdmin = async () => {
      try {
        const response = await axios.get(`${API_URL}/auth/check-main-admin`);
        const hasMainAdmin = response.data.data.hasMainAdmin;

        setIsFirstTimeAdmin(!hasMainAdmin);

        if (hasMainAdmin) {
          setAccessGranted(false);
          setShowAccessModal(true);
        } else {
          setAccessGranted(true);
        }
      } catch (error) {
        console.error("Error checking main admin:", error);
        setIsFirstTimeAdmin(true);
        setAccessGranted(true);
      } finally {
        setCheckingSystem(false);
      }
    };

    checkMainAdmin();
  }, []);

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setProfileImage(result);
    };
    reader.readAsDataURL(file);
    return false;
  };

  const onFinish = async (values: RegisterFormValues) => {
    setLoading(true);
    try {
      const finalSpecificRole =
        values.specificRole === "custom"
          ? values.customRole
          : values.specificRole;

      const finalDepartment =
        values.department === "custom"
          ? values.customDepartment
          : values.department;

      if (values.userRole === "admin") {
        const adminData = {
          name: values.name,
          email: values.email,
          password: values.password,
          userRole: values.userRole,
          specificRole: finalSpecificRole,
          profileImage: profileImage || "",
          schoolName: values.schoolName,
          schoolEmail: values.schoolEmail,
          schoolAddress: values.schoolAddress,
          timezone: values.timezone,
          ...(adminCredentials && {
            adminEmail: adminCredentials.email,
            adminPassword: adminCredentials.password,
          }),
        };

        await dispatch(registerAdmin(adminData)).unwrap();

        if (isFirstTimeAdmin) {
          Modal.success({
            title: "Registration Successful!",
            content: (
              <div>
                <p>Welcome to School Attendance System!</p>
                <p style={{ color: "#0066FF", marginTop: 8 }}>
                  You have been registered as the main administrator.
                </p>
              </div>
            ),
            okText: "Go to Dashboard",
            onOk: () => {
              router.push("/dashboard");
            },
          });
        } else {
          message.success("Admin registered successfully!");
          form.resetFields();
          setProfileImage("");
          setUserRole("");
        }
      } else if (values.userRole === "teacher") {
        const teacherData = {
          name: values.name,
          email: values.email,
          password: values.password,
          userRole: values.userRole,
          education: values.education,
          yearsOfExperience: values.yearsOfExperience,
          department: finalDepartment,
          salary: values.salary,
          currency: values.currency,
          profileImage: profileImage || "",
          adminEmail: adminCredentials?.email,
          adminPassword: adminCredentials?.password,
        };

        await dispatch(registerTeacher(teacherData)).unwrap();
        message.success("Teacher registered successfully!");
        form.resetFields();
        setProfileImage("");
        setUserRole("");
      } else if (values.userRole === "student") {
        const studentData = {
          name: values.name,
          email: values.email,
          password: values.password,
          userRole: values.userRole,
          class: values.class,
          section: values.section,
          rollNumber: values.rollNumber,
          dateOfBirth: values.dateOfBirth,
          bloodGroup: values.bloodGroup,
          parentName: values.parentName,
          parentPhone: values.parentPhone,
          parentEmail: values.parentEmail,
          admissionDate: values.admissionDate,
          profileImage: profileImage || "",
          adminEmail: adminCredentials?.email,
          adminPassword: adminCredentials?.password,
        };

        await dispatch(registerStudent(studentData)).unwrap();
        message.success("Student registered successfully!");
        form.resetFields();
        setProfileImage("");
        setUserRole("");
      }
    } catch (error: any) {
      message.error(error || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = (value: string) => {
    setUserRole(value);
    setShowCustomRole(false);
    setShowCustomDepartment(false);
    form.setFieldValue("specificRole", undefined);
    form.setFieldValue("customRole", undefined);
    form.setFieldValue("department", undefined);
    form.setFieldValue("customDepartment", undefined);
  };

  const handleSpecificRoleChange = (value: string) => {
    if (value === "custom") {
      setShowCustomRole(true);
    } else {
      setShowCustomRole(false);
      form.setFieldValue("customRole", undefined);
    }
  };

  const handleDepartmentChange = (value: string) => {
    if (value === "custom") {
      setShowCustomDepartment(true);
    } else {
      setShowCustomDepartment(false);
      form.setFieldValue("customDepartment", undefined);
    }
  };

  const handleAccessSuccess = async (email: string, password: string) => {
    setVerifyingAdmin(true);
    try {
      const response = await axios.post(`${API_URL}/auth/verify-admin`, {
        adminEmail: email,
        adminPassword: password,
      });

      if (response.data.success) {
        setAdminCredentials({ email, password });
        setAccessGranted(true);
        setShowAccessModal(false);
        message.success("Admin verified successfully!");
      }
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || "Invalid admin credentials!";
      message.error(errorMessage);
    } finally {
      setVerifyingAdmin(false);
    }
  };

  // Show loading while checking system
  if (checkingSystem) {
    return (
      <>
        <Head>
          <title>Register | School Attendance System</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </Head>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: "100vh",
            background: "#f0f2f5",
          }}
        >
          <Card style={{ textAlign: "center", padding: "40px" }}>
            <div style={{ fontSize: 24, marginBottom: 16 }}>🔄</div>
            <Text>Loading registration page...</Text>
          </Card>
        </div>
      </>
    );
  }

  // Show access modal if admin verification required
  if (!accessGranted) {
    return (
      <>
        <Head>
          <title>Register | School Attendance System</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </Head>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: "100vh",
            background: "#f0f2f5",
            padding: "20px",
          }}
        >
          <Card
            style={{
              width: "100%",
              maxWidth: 450,
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
              borderRadius: "8px",
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: 80,
                height: 80,
                background: "linear-gradient(135deg, #0066FF, #00D4B1)",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 24px",
              }}
            >
              <LockOutlined style={{ fontSize: 40, color: "white" }} />
            </div>
            <Title level={3}>Admin Access Required</Title>
            <Text
              type="secondary"
              style={{ display: "block", marginBottom: 24 }}
            >
              Only administrators can register new users. Please verify your
              admin credentials to continue.
            </Text>
            <Button
              size="large"
              block
              onClick={() => setShowAccessModal(true)}
              style={{
                background: "linear-gradient(135deg, #00D4B1, #0066FF)",
                color: "white",
                border: "none",
                fontWeight: 500,
                height: 45,
              }}
            >
              Verify Admin Access
            </Button>
            <div style={{ marginTop: 16 }}>
              <Text type="secondary">
                Already have an account?{" "}
                <Link href="/login" style={{ fontWeight: 500 }}>
                  Login here
                </Link>
              </Text>
            </div>
          </Card>
        </div>
        <AdminAccessModal
          visible={showAccessModal}
          onCancel={() => setShowAccessModal(false)}
          onSuccess={handleAccessSuccess}
          loading={verifyingAdmin}
        />
      </>
    );
  }

  return (
    <>
      <Head>
        <title>Register | School Attendance System</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
          background: "#f0f2f5",
          padding: "20px",
        }}
      >
        <Card
          style={{
            width: "100%",
            maxWidth: 1000,
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            borderRadius: "8px",
          }}
        >
          <div style={{ marginBottom: 24 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  background: "linear-gradient(135deg, #0066FF, #00D4B1)",
                  borderRadius: "8px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                  fontWeight: "bold",
                  fontSize: "18px",
                }}
              >
                FT
              </div>

              <Title
                level={2}
                style={{ margin: 0, textAlign: "center", flex: 1 }}
              >
                Register
              </Title>

              <div style={{ width: 40 }}></div>
            </div>

            {isFirstTimeAdmin ? (
              <div
                style={{
                  background: "#e6f7ff",
                  border: "1px solid #91d5ff",
                  borderRadius: "6px",
                  padding: "12px",
                  textAlign: "center",
                }}
              >
                <Text style={{ color: "#0050b3", fontSize: "13px" }}>
                  <strong>First Time Setup:</strong> You're registering as the
                  main admin. Save your Email & Password after registration!
                </Text>
              </div>
            ) : (
              <div
                style={{
                  background: "#f6ffed",
                  border: "1px solid #b7eb8f",
                  borderRadius: "6px",
                  padding: "12px",
                  textAlign: "center",
                }}
              >
                <Text style={{ color: "#389e0d", fontSize: "13px" }}>
                  <strong>Admin Verified:</strong> You can now register admins,
                  teachers, or students for your school.
                </Text>
              </div>
            )}
          </div>

          <Form
            form={form}
            name="register"
            onFinish={onFinish}
            layout="vertical"
            size="large"
            autoComplete="off"
          >
            {/* Profile Image */}
            <Form.Item label="Profile Image">
              <div style={{ textAlign: "center" }}>
                <Upload
                  beforeUpload={handleImageUpload}
                  accept="image/*"
                  showUploadList={false}
                  maxCount={1}
                >
                  <div
                    style={{
                      position: "relative",
                      display: "inline-block",
                      cursor: "pointer",
                    }}
                  >
                    <Avatar
                      size={120}
                      src={profileImage}
                      icon={!profileImage && <UserOutlined />}
                    />
                    <div
                      style={{
                        position: "absolute",
                        bottom: 0,
                        right: 0,
                        width: 36,
                        height: 36,
                        borderRadius: "50%",
                        background: "linear-gradient(135deg, #00D4B1, #0066FF)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        border: "3px solid white",
                        boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                      }}
                    >
                      <CameraOutlined
                        style={{ color: "white", fontSize: 16 }}
                      />
                    </div>
                  </div>
                </Upload>
                <div style={{ marginTop: 8 }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Click avatar to upload image
                  </Text>
                </div>
              </div>
            </Form.Item>

            {/* Basic Information */}
            <Row gutter={[16, 0]}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="name"
                  label="Full Name"
                  rules={[
                    { required: true, message: "Please input full name!" },
                    { min: 2, message: "Name must be at least 2 characters!" },
                  ]}
                >
                  <Input
                    prefix={<UserOutlined style={{ color: "#bfbfbf" }} />}
                    placeholder="Enter full name"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  name="email"
                  label="Email"
                  rules={[
                    { required: true, message: "Please input email!" },
                    { type: "email", message: "Please enter a valid email!" },
                  ]}
                >
                  <Input
                    prefix={<MailOutlined style={{ color: "#bfbfbf" }} />}
                    placeholder="Enter email"
                  />
                </Form.Item>
              </Col>
            </Row>

            {/* User Role */}
            <Row gutter={[16, 0]}>
              <Col xs={24}>
                <Form.Item
                  label="User Role"
                  name="userRole"
                  rules={[
                    { required: true, message: "Please select user role!" },
                  ]}
                >
                  <Select
                    placeholder="Select user role"
                    onChange={handleRoleChange}
                    suffixIcon={<TeamOutlined style={{ color: "#bfbfbf" }} />}
                  >
                    <Option value="admin">Admin</Option>
                    <Option value="teacher">Teacher</Option>
                    <Option value="student">Student</Option>
                  </Select>
                </Form.Item>
              </Col>
            </Row>

            {/* Admin Specific Fields */}
            {userRole === "admin" && (
              <>
                <Row gutter={[16, 0]}>
                  <Col xs={24} md={showCustomRole ? 12 : 24}>
                    <Form.Item
                      label="Admin Role"
                      name="specificRole"
                      rules={[
                        {
                          required: true,
                          message: "Please select admin role!",
                        },
                      ]}
                    >
                      <Select
                        placeholder="Select admin role"
                        onChange={handleSpecificRoleChange}
                      >
                        {adminRoles.map((role) => (
                          <Option key={role} value={role}>
                            {role}
                          </Option>
                        ))}
                        <Option value="custom">Custom Role</Option>
                      </Select>
                    </Form.Item>
                  </Col>

                  {showCustomRole && (
                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Custom Admin Role"
                        name="customRole"
                        rules={[
                          {
                            required: true,
                            message: "Please enter custom role!",
                          },
                        ]}
                      >
                        <Input placeholder="Enter custom admin role" />
                      </Form.Item>
                    </Col>
                  )}
                </Row>

                <div style={{ marginTop: 24, marginBottom: 16 }}>
                  <Text strong style={{ fontSize: 16, color: "#0066FF" }}>
                    School Information
                  </Text>
                </div>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="School Name"
                      name="schoolName"
                      rules={[
                        {
                          required: true,
                          message: "Please enter school name!",
                        },
                      ]}
                    >
                      <Input
                        prefix={<BankOutlined style={{ color: "#bfbfbf" }} />}
                        placeholder="Enter school name"
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} md={12}>
                    <Form.Item
                      label="School Email"
                      name="schoolEmail"
                      rules={[
                        {
                          required: true,
                          message: "Please enter school email!",
                        },
                        {
                          type: "email",
                          message: "Please enter a valid email!",
                        },
                      ]}
                    >
                      <Input
                        prefix={<MailOutlined style={{ color: "#bfbfbf" }} />}
                        placeholder="school@example.com"
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="School Address"
                      name="schoolAddress"
                      rules={[
                        {
                          required: true,
                          message: "Please enter school address!",
                        },
                      ]}
                    >
                      <Input.TextArea
                        placeholder="Enter complete address"
                        rows={1}
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Time Zone"
                      name="timezone"
                      rules={[
                        {
                          required: true,
                          message: "Please select timezone!",
                        },
                      ]}
                    >
                      <Select
                        placeholder="Select timezone"
                        showSearch
                        suffixIcon={
                          <GlobalOutlined style={{ color: "#bfbfbf" }} />
                        }
                      >
                        {timezones.map((tz) => (
                          <Option key={tz} value={tz}>
                            {tz}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                </Row>
              </>
            )}

            {/* Teacher Specific Fields */}
            {userRole === "teacher" && (
              <>
                <div style={{ marginTop: 24, marginBottom: 16 }}>
                  <Text strong style={{ fontSize: 16, color: "#0066FF" }}>
                    Teacher Information
                  </Text>
                </div>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Education Level"
                      name="education"
                      rules={[
                        {
                          required: true,
                          message: "Please select education level!",
                        },
                      ]}
                    >
                      <Select
                        placeholder="Select education level"
                        suffixIcon={
                          <BookOutlined style={{ color: "#bfbfbf" }} />
                        }
                      >
                        {educationLevels.map((level) => (
                          <Option key={level} value={level}>
                            {level}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>

                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Years of Experience"
                      name="yearsOfExperience"
                      rules={[
                        {
                          required: true,
                          message: "Please enter years of experience!",
                        },
                      ]}
                    >
                      <InputNumber
                        style={{ width: "100%" }}
                        min={0}
                        max={50}
                        placeholder="Enter years of experience"
                        prefix={<TrophyOutlined />}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={showCustomDepartment ? 12 : 24}>
                    <Form.Item
                      label="Department/Subject"
                      name="department"
                      rules={[
                        {
                          required: true,
                          message: "Please select department!",
                        },
                      ]}
                    >
                      <Select
                        placeholder="Select department"
                        onChange={handleDepartmentChange}
                      >
                        {teacherDepartments.map((dept) => (
                          <Option key={dept} value={dept}>
                            {dept}
                          </Option>
                        ))}
                        <Option value="custom">Custom Department</Option>
                      </Select>
                    </Form.Item>
                  </Col>

                  {showCustomDepartment && (
                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Custom Department"
                        name="customDepartment"
                        rules={[
                          {
                            required: true,
                            message: "Please enter custom department!",
                          },
                        ]}
                      >
                        <Input placeholder="Enter custom department" />
                      </Form.Item>
                    </Col>
                  )}
                </Row>

                <div style={{ marginTop: 24, marginBottom: 16 }}>
                  <Text strong style={{ fontSize: 16, color: "#0066FF" }}>
                    Compensation Details
                  </Text>
                </div>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Currency"
                      name="currency"
                      rules={[
                        {
                          required: true,
                          message: "Please select currency!",
                        },
                      ]}
                    >
                      <Select
                        placeholder="Select currency"
                        onChange={(value) => setSelectedCurrency(value)}
                      >
                        {currencies.map((curr) => (
                          <Option key={curr.symbol} value={curr.symbol}>
                            {curr.symbol} - {curr.name}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>

                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Monthly Salary"
                      name="salary"
                      rules={[
                        {
                          required: true,
                          message: "Please enter salary!",
                        },
                        {
                          type: "number",
                          min: 0,
                          message: "Salary must be positive!",
                        },
                      ]}
                    >
                      <InputNumber
                        placeholder="Enter monthly salary"
                        style={{ width: "100%" }}
                        min={0}
                        addonBefore={selectedCurrency}
                        formatter={(value) =>
                          `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                        }
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </>
            )}

            {/* Student Specific Fields */}
            {userRole === "student" && (
              <>
                <div style={{ marginTop: 24, marginBottom: 16 }}>
                  <Text strong style={{ fontSize: 16, color: "#0066FF" }}>
                    Student Information
                  </Text>
                </div>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={8}>
                    <Form.Item
                      label="Class"
                      name="class"
                      rules={[
                        {
                          required: true,
                          message: "Please select class!",
                        },
                      ]}
                    >
                      <Select
                        placeholder="Select class"
                        suffixIcon={
                          <BookOutlined style={{ color: "#bfbfbf" }} />
                        }
                      >
                        {studentClasses.map((cls) => (
                          <Option key={cls} value={cls}>
                            {cls}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>

                  <Col xs={24} md={8}>
                    <Form.Item
                      label="Section"
                      name="section"
                      rules={[
                        {
                          required: true,
                          message: "Please select section!",
                        },
                      ]}
                    >
                      <Select placeholder="Select section">
                        {studentSections.map((sec) => (
                          <Option key={sec} value={sec}>
                            Section {sec}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>

                  <Col xs={24} md={8}>
                    <Form.Item
                      label="Roll Number"
                      name="rollNumber"
                      rules={[
                        {
                          required: true,
                          message: "Please enter roll number!",
                        },
                      ]}
                    >
                      <Input
                        placeholder="Enter roll number"
                        prefix={<IdcardOutlined style={{ color: "#bfbfbf" }} />}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Date of Birth"
                      name="dateOfBirth"
                      rules={[
                        {
                          required: true,
                          message: "Please select date of birth!",
                        },
                      ]}
                    >
                      <Input type="date" placeholder="Select date of birth" />
                    </Form.Item>
                  </Col>

                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Blood Group"
                      name="bloodGroup"
                      rules={[
                        {
                          required: true,
                          message: "Please select blood group!",
                        },
                      ]}
                    >
                      <Select placeholder="Select blood group">
                        {bloodGroups.map((bg) => (
                          <Option key={bg} value={bg}>
                            {bg}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Admission Date"
                      name="admissionDate"
                      rules={[
                        {
                          required: true,
                          message: "Please select admission date!",
                        },
                      ]}
                    >
                      <Input
                        type="date"
                        placeholder="Select admission date"
                        prefix={
                          <CalendarOutlined style={{ color: "#bfbfbf" }} />
                        }
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <div style={{ marginTop: 24, marginBottom: 16 }}>
                  <Text strong style={{ fontSize: 16, color: "#0066FF" }}>
                    Parent/Guardian Information
                  </Text>
                </div>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Parent/Guardian Name"
                      name="parentName"
                      rules={[
                        {
                          required: true,
                          message: "Please enter parent name!",
                        },
                      ]}
                    >
                      <Input
                        placeholder="Enter parent/guardian name"
                        prefix={<UserOutlined style={{ color: "#bfbfbf" }} />}
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Parent Phone"
                      name="parentPhone"
                      rules={[
                        {
                          required: true,
                          message: "Please enter parent phone!",
                        },
                      ]}
                    >
                      <Input placeholder="Enter parent phone number" />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Parent Email"
                      name="parentEmail"
                      rules={[
                        {
                          required: true,
                          message: "Please enter parent email!",
                        },
                        {
                          type: "email",
                          message: "Please enter a valid email!",
                        },
                      ]}
                    >
                      <Input
                        placeholder="Enter parent email"
                        prefix={<MailOutlined style={{ color: "#bfbfbf" }} />}
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </>
            )}

            {/* Password Fields */}
            <Row gutter={[16, 0]}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="password"
                  label="Password"
                  rules={[
                    { required: true, message: "Please input password!" },
                    {
                      min: 6,
                      message: "Password must be at least 6 characters!",
                    },
                  ]}
                  hasFeedback
                >
                  <Input.Password
                    prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
                    placeholder="Enter password"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  name="confirmPassword"
                  label="Confirm Password"
                  dependencies={["password"]}
                  hasFeedback
                  rules={[
                    {
                      required: true,
                      message: "Please confirm password!",
                    },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue("password") === value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(
                          new Error("Passwords do not match!")
                        );
                      },
                    }),
                  ]}
                >
                  <Input.Password
                    prefix={<LockOutlined style={{ color: "#bfbfbf" }} />}
                    placeholder="Confirm password"
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item>
              <Button
                htmlType="submit"
                loading={loading || authLoading}
                block
                style={{
                  height: 45,
                  fontSize: 16,
                  fontWeight: 500,
                  color: "white",
                  background: "linear-gradient(135deg, #00D4B1, #0066FF)",
                  border: "none",
                }}
              >
                Register
              </Button>
            </Form.Item>

            <div style={{ textAlign: "center" }}>
              <Text type="secondary">
                Already have an account?{" "}
                <Link href="/login" style={{ fontWeight: 500 }}>
                  Login here
                </Link>
              </Text>
            </div>
          </Form>
        </Card>
      </div>

      <AdminAccessModal
        visible={showAccessModal}
        onCancel={() => setShowAccessModal(false)}
        onSuccess={handleAccessSuccess}
        loading={verifyingAdmin}
      />
    </>
  );
}
