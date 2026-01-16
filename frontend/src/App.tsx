import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_GATEWAY_URL = process.env.REACT_APP_API_GATEWAY_URL || 'http://localhost:8080';

interface Student {
  id: number;
  name: string;
  email: string;
}

interface Course {
  id: number;
  name: string;
  description: string;
  enrolledStudentIds?: number[];
}

interface HealthStatus {
  service: string;
  status: string;
}

const App: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [healthStatus, setHealthStatus] = useState<HealthStatus[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form states
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [showEnrollForm, setShowEnrollForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  
  // Form data
  const [studentForm, setStudentForm] = useState({ name: '', email: '' });
  const [courseForm, setCourseForm] = useState({ name: '', description: '' });
  const [enrollForm, setEnrollForm] = useState({ courseId: '', studentId: '' });
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [studentsRes, coursesRes, healthRes] = await Promise.all([
        axios.get(`${API_GATEWAY_URL}/api/students`),
        axios.get(`${API_GATEWAY_URL}/api/courses`),
        axios.get(`${API_GATEWAY_URL}/actuator/health`)
      ]);

      setStudents(studentsRes.data);
      setCourses(coursesRes.data);
      
      const health = healthRes.data?.components || {};
      setHealthStatus(Object.entries(health).map(([service, status]: [string, any]) => ({
        service,
        status: status.status || 'UNKNOWN'
      })));
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  // Student operations
  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${API_GATEWAY_URL}/api/students`, studentForm);
      showMessage('success', 'Student created successfully!');
      setStudentForm({ name: '', email: '' });
      setShowStudentForm(false);
      fetchData();
    } catch (error: any) {
      showMessage('error', error.response?.data || 'Failed to create student');
    }
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    try {
      await axios.put(`${API_GATEWAY_URL}/api/students/${editingStudent.id}`, studentForm);
      showMessage('success', 'Student updated successfully!');
      setStudentForm({ name: '', email: '' });
      setEditingStudent(null);
      fetchData();
    } catch (error: any) {
      showMessage('error', error.response?.data || 'Failed to update student');
    }
  };

  const handleDeleteStudent = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await axios.delete(`${API_GATEWAY_URL}/api/students/${id}`);
      showMessage('success', 'Student deleted successfully!');
      fetchData();
    } catch (error: any) {
      showMessage('error', error.response?.data || 'Failed to delete student');
    }
  };

  const openEditStudent = (student: Student) => {
    setEditingStudent(student);
    setStudentForm({ name: student.name, email: student.email });
    setShowStudentForm(true);
  };

  // Course operations
  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${API_GATEWAY_URL}/api/courses`, courseForm);
      showMessage('success', 'Course created successfully!');
      setCourseForm({ name: '', description: '' });
      setShowCourseForm(false);
      fetchData();
    } catch (error: any) {
      showMessage('error', error.response?.data || 'Failed to create course');
    }
  };

  const handleUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    try {
      await axios.put(`${API_GATEWAY_URL}/api/courses/${editingCourse.id}`, courseForm);
      showMessage('success', 'Course updated successfully!');
      setCourseForm({ name: '', description: '' });
      setEditingCourse(null);
      fetchData();
    } catch (error: any) {
      showMessage('error', error.response?.data || 'Failed to update course');
    }
  };

  const handleDeleteCourse = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    try {
      await axios.delete(`${API_GATEWAY_URL}/api/courses/${id}`);
      showMessage('success', 'Course deleted successfully!');
      fetchData();
    } catch (error: any) {
      showMessage('error', error.response?.data || 'Failed to delete course');
    }
  };

  const openEditCourse = (course: Course) => {
    setEditingCourse(course);
    setCourseForm({ name: course.name, description: course.description });
    setShowCourseForm(true);
  };

  // Enrollment operation
  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${API_GATEWAY_URL}/api/courses/${enrollForm.courseId}/enroll/${enrollForm.studentId}`);
      showMessage('success', 'Student enrolled successfully!');
      setEnrollForm({ courseId: '', studentId: '' });
      setShowEnrollForm(false);
      fetchData();
    } catch (error: any) {
      showMessage('error', error.response?.data || 'Failed to enroll student');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'UP':
        return '#4caf50';
      case 'DOWN':
        return '#f44336';
      default:
        return '#ff9800';
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Smart Campus Platform</h1>
        <p>Microservices Dashboard</p>
      </header>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="container">
        <section className="health-section">
          <h2>Service Health Status</h2>
          <div className="health-grid">
            {healthStatus.map((item, index) => (
              <div key={index} className="health-card">
                <span className="health-service">{item.service}</span>
                <span 
                  className="health-status" 
                  style={{ color: getStatusColor(item.status) }}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        <div className="data-grid">
          <section className="students-section">
            <div className="section-header">
              <h2>Students</h2>
              <button className="btn btn-primary" onClick={() => {
                setEditingStudent(null);
                setStudentForm({ name: '', email: '' });
                setShowStudentForm(true);
              }}>
                + Add Student
              </button>
            </div>
            {loading ? (
              <p>Loading...</p>
            ) : (
              <div className="list-container">
                {students.length === 0 ? (
                  <p className="empty-message">No students found</p>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student) => (
                        <tr key={student.id}>
                          <td>{student.id}</td>
                          <td>{student.name}</td>
                          <td>{student.email}</td>
                          <td>
                            <button className="btn btn-small btn-edit" onClick={() => openEditStudent(student)}>
                              Edit
                            </button>
                            <button className="btn btn-small btn-delete" onClick={() => handleDeleteStudent(student.id)}>
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </section>

          <section className="courses-section">
            <div className="section-header">
              <h2>Courses</h2>
              <button className="btn btn-primary" onClick={() => {
                setEditingCourse(null);
                setCourseForm({ name: '', description: '' });
                setShowCourseForm(true);
              }}>
                + Add Course
              </button>
            </div>
            {loading ? (
              <p>Loading...</p>
            ) : (
              <div className="list-container">
                {courses.length === 0 ? (
                  <p className="empty-message">No courses found</p>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Description</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {courses.map((course) => (
                        <tr key={course.id}>
                          <td>{course.id}</td>
                          <td>{course.name}</td>
                          <td>{course.description}</td>
                          <td>
                            <button className="btn btn-small btn-edit" onClick={() => openEditCourse(course)}>
                              Edit
                            </button>
                            <button className="btn btn-small btn-delete" onClick={() => handleDeleteCourse(course.id)}>
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </section>
        </div>

        <section className="enrollment-section">
          <div className="section-header">
            <h2>Enrollments</h2>
            <button className="btn btn-primary" onClick={() => setShowEnrollForm(true)}>
              + Enroll Student
            </button>
          </div>
          <div className="list-container">
            {courses.length === 0 ? (
              <p className="empty-message">No enrollments found</p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Enrolled Students</th>
                    <th>Count</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((course) => (
                    <tr key={course.id}>
                      <td>{course.name}</td>
                      <td>
                        {course.enrolledStudentIds && course.enrolledStudentIds.length > 0 ? (
                          course.enrolledStudentIds.map((studentId) => {
                            const student = students.find(s => s.id === studentId);
                            return student ? (
                              <span key={studentId} className="student-badge">
                                {student.name}
                              </span>
                            ) : (
                              <span key={studentId} className="student-badge">
                                Student ID: {studentId}
                              </span>
                            );
                          })
                        ) : (
                          <span className="empty-text">No students enrolled</span>
                        )}
                      </td>
                      <td>{course.enrolledStudentIds?.length || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* Student Form Modal */}
      {showStudentForm && (
        <div className="modal-overlay" onClick={() => {
          setShowStudentForm(false);
          setEditingStudent(null);
          setStudentForm({ name: '', email: '' });
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>{editingStudent ? 'Edit Student' : 'Create Student'}</h3>
            <form onSubmit={editingStudent ? handleUpdateStudent : handleCreateStudent}>
              <div className="form-group">
                <label>Name:</label>
                <input
                  type="text"
                  value={studentForm.name}
                  onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Email:</label>
                <input
                  type="email"
                  value={studentForm.email}
                  onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                  required
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {editingStudent ? 'Update' : 'Create'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowStudentForm(false);
                  setEditingStudent(null);
                  setStudentForm({ name: '', email: '' });
                }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Course Form Modal */}
      {showCourseForm && (
        <div className="modal-overlay" onClick={() => {
          setShowCourseForm(false);
          setEditingCourse(null);
          setCourseForm({ name: '', description: '' });
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>{editingCourse ? 'Edit Course' : 'Create Course'}</h3>
            <form onSubmit={editingCourse ? handleUpdateCourse : handleCreateCourse}>
              <div className="form-group">
                <label>Name:</label>
                <input
                  type="text"
                  value={courseForm.name}
                  onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description:</label>
                <textarea
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  required
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {editingCourse ? 'Update' : 'Create'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowCourseForm(false);
                  setEditingCourse(null);
                  setCourseForm({ name: '', description: '' });
                }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enrollment Form Modal */}
      {showEnrollForm && (
        <div className="modal-overlay" onClick={() => {
          setShowEnrollForm(false);
          setEnrollForm({ courseId: '', studentId: '' });
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Enroll Student in Course</h3>
            <form onSubmit={handleEnrollStudent}>
              <div className="form-group">
                <label>Student:</label>
                <select
                  value={enrollForm.studentId}
                  onChange={(e) => setEnrollForm({ ...enrollForm, studentId: e.target.value })}
                  required
                >
                  <option value="">Select a student</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} ({student.email})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Course:</label>
                <select
                  value={enrollForm.courseId}
                  onChange={(e) => setEnrollForm({ ...enrollForm, courseId: e.target.value })}
                  required
                >
                  <option value="">Select a course</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  Enroll
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowEnrollForm(false);
                  setEnrollForm({ courseId: '', studentId: '' });
                }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
