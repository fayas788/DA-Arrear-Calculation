import React, { useState, useEffect } from 'react';
import { Download, FileSpreadsheet, Plus, Trash2, Settings, Users, Calculator, Edit2, X, AlertCircle, CheckCircle } from 'lucide-react';
import { exportExcel } from './exportExcel';
import { exportPdf } from './exportPdf';
import './index.css';

const DEFAULT_BILL_INFO = {
  schoolName: "",
  goDetails: "",
  globalDuePercent: "",
  globalDrawnPercent: "",
  availableMonths: []
};

function App() {
  const [billInfo, setBillInfo] = useState(() => {
    try {
      const saved = localStorage.getItem('daArrearBillInfo');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse bill info from local storage', e);
    }
    return DEFAULT_BILL_INFO;
  });

  const [employees, setEmployees] = useState(() => {
    try {
      const saved = localStorage.getItem('daArrearEmployees');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse employees from local storage', e);
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem('daArrearBillInfo', JSON.stringify(billInfo));
  }, [billInfo]);

  useEffect(() => {
    localStorage.setItem('daArrearEmployees', JSON.stringify(employees));
  }, [employees]);

  const [monthInput, setMonthInput] = useState("");
  const [toasts, setToasts] = useState([]);
  
  const [touchedSettings, setTouchedSettings] = useState({
    schoolName: false,
    goDetails: false,
    globalDuePercent: false,
    globalDrawnPercent: false,
  });

  const handleSettingBlur = (field) => {
    setTouchedSettings(prev => ({ ...prev, [field]: true }));
  };

  const showToast = (message, type = 'error') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000); // 4 seconds for better readability
  };

  const handleAddAvailableMonth = () => {
    if (!monthInput) {
      showToast("Please select a valid month.", "error");
      return;
    }
    const [year, month] = monthInput.split('-');
    const date = new Date(year, month - 1);
    const formatted = (date.toLocaleString('default', { month: 'short' }) + '-' + year.slice(2)).toUpperCase();

    if (!billInfo.availableMonths.includes(formatted)) {
      setBillInfo({ ...billInfo, availableMonths: [...billInfo.availableMonths, formatted] });
      setMonthInput("");
      showToast(`Added ${formatted}`, "success");
    } else {
      showToast(`${formatted} is already in the list.`, "error");
    }
  };

  const handleRemoveAvailableMonth = (m) => {
    setBillInfo({ ...billInfo, availableMonths: billInfo.availableMonths.filter(x => x !== m) });
    showToast(`Removed ${m}`, "success");
  };

  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, message: '', onConfirm: null });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 3;
  const totalPages = Math.max(1, Math.ceil(employees.length / itemsPerPage));

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [totalPages, currentPage]);

  const currentEmployees = employees.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isReorderModalOpen, setIsReorderModalOpen] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [editingEmpId, setEditingEmpId] = useState(null);

  const [formData, setFormData] = useState({
    name: "", designation: "", level: "", empId: "", isCps: true, defaultBasicPay: "", months: {}
  });

  const openAddModal = () => {
    const initialMonths = {};
    billInfo.availableMonths.forEach(m => {
      initialMonths[m] = { selected: true, basicPay: "", duePercent: billInfo.globalDuePercent, drawnPercent: billInfo.globalDrawnPercent };
    });
    setFormData({
      name: "", designation: "", level: "", empId: "", isCps: true, defaultBasicPay: "", months: initialMonths
    });
    setEditingEmpId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (emp) => {
    const initialMonths = {};
    billInfo.availableMonths.forEach(m => {
      const existing = emp.months.find(x => x.monthStr === m);
      if (existing) {
        initialMonths[m] = { selected: true, basicPay: existing.basicPay, duePercent: existing.duePercent, drawnPercent: existing.drawnPercent };
      } else {
        initialMonths[m] = { selected: false, basicPay: emp.months.length > 0 ? emp.months[0].basicPay : "", duePercent: billInfo.globalDuePercent, drawnPercent: billInfo.globalDrawnPercent };
      }
    });
    setFormData({
      name: emp.name, designation: emp.designation, level: emp.level, empId: emp.empId, isCps: emp.isCps,
      defaultBasicPay: emp.months.length > 0 ? emp.months[0].basicPay : "", months: initialMonths
    });
    setEditingEmpId(emp.id);
    setIsModalOpen(true);
  };

  const handleDefaultPayChange = (e) => {
    const val = e.target.value;
    setFormData(prev => {
      const newMonths = { ...prev.months };
      Object.keys(newMonths).forEach(m => { newMonths[m].basicPay = val; });
      return { ...prev, defaultBasicPay: val, months: newMonths };
    });
  };

  const handleMonthChange = (m, field, value) => {
    setFormData(prev => ({
      ...prev, months: { ...prev.months, [m]: { ...prev.months[m], [field]: value } }
    }));
  };

  const handleSaveEmployee = (e) => {
    e.preventDefault();

    // Modern Custom Validation replacing HTML5 'required'
    if (!formData.name.trim()) return showToast("Employee Name is required.", "error");
    if (!formData.designation.trim()) return showToast("Designation is required.", "error");
    if (!formData.level.trim()) return showToast("Level / Scale of Pay is required.", "error");
    if (!formData.empId.trim()) return showToast("Employee ID is required.", "error");

    const selectedMonths = [];
    for (const m of billInfo.availableMonths) {
      const mData = formData.months[m];
      if (mData.selected) {
        if (mData.basicPay === "" || mData.basicPay === null) return showToast(`Please fill Basic Pay for selected month: ${m}`, "error");
        if (mData.duePercent === "" || mData.duePercent === null) return showToast(`Please fill Due DA % for selected month: ${m}`, "error");
        if (mData.drawnPercent === "" || mData.drawnPercent === null) return showToast(`Please fill Drawn DA % for selected month: ${m}`, "error");

        selectedMonths.push({
          monthStr: m, basicPay: Number(mData.basicPay), duePercent: Number(mData.duePercent), drawnPercent: Number(mData.drawnPercent)
        });
      }
    }

    if (selectedMonths.length === 0) {
      return showToast("Please select at least one month for DA calculation.", "error");
    }

    const empData = {
      id: editingEmpId || Date.now().toString(),
      name: formData.name.trim(), designation: formData.designation.trim(), level: formData.level.trim(), empId: formData.empId.trim(), isCps: formData.isCps, months: selectedMonths
    };

    if (editingEmpId) {
      setEmployees(employees.map(emp => emp.id === editingEmpId ? empData : emp));
      showToast("Employee updated successfully", "success");
    } else {
      setEmployees([...employees, empData]);
      showToast("Employee added successfully", "success");
    }
    setIsModalOpen(false);
  };

  const removeEmployee = (id) => {
    setConfirmDialog({
      isOpen: true,
      message: 'Are you sure you want to remove this employee?',
      onConfirm: () => {
        setEmployees(prev => prev.filter(emp => emp.id !== id));
        showToast("Employee removed", "success");
        setConfirmDialog({ isOpen: false, message: '', onConfirm: null });
      }
    });
  };

  const clearAllData = () => {
    setConfirmDialog({
      isOpen: true,
      message: 'WARNING: This will delete all employees and reset bill settings! Are you sure?',
      onConfirm: () => {
        setEmployees([]);
        setBillInfo(DEFAULT_BILL_INFO);
        setCurrentPage(1);
        showToast("All data cleared successfully", "success");
        setConfirmDialog({ isOpen: false, message: '', onConfirm: null });
      }
    });
  };

  const validateExport = () => {
    if (!billInfo.schoolName.trim()) { showToast("School Name is required in Bill Settings.", "error"); return false; }
    if (!billInfo.goDetails.trim()) { showToast("G.O. Details are required in Bill Settings.", "error"); return false; }
    if (billInfo.globalDuePercent === "" || billInfo.globalDuePercent === null) { showToast("Global Due DA % is required.", "error"); return false; }
    if (billInfo.globalDrawnPercent === "" || billInfo.globalDrawnPercent === null) { showToast("Global Drawn DA % is required.", "error"); return false; }
    if (employees.length === 0) { showToast("No employees to export. Add employees first.", "error"); return false; }
    return true;
  };

  const getDynamicBillTitle = () => {
    if (billInfo.availableMonths.length === 0) return "DA ARREAR BILL";

    const parseMonth = (m) => {
      const [mon, yr] = m.split('-');
      const monthIndex = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'].indexOf(mon);
      return new Date(2000 + parseInt(yr), monthIndex);
    };

    const sorted = [...billInfo.availableMonths].sort((a, b) => parseMonth(a) - parseMonth(b));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];

    const formatFull = (mStr) => {
      const d = parseMonth(mStr);
      return `${d.toLocaleString('en-US', { month: 'long' }).toUpperCase()} ${d.getFullYear()}`;
    };

    if (first === last) {
      return `DA ARREAR FOR THE MONTH OF ${formatFull(first)}`;
    }
    return `DA ARREAR FOR THE MONTH OF ${formatFull(first)} TO ${formatFull(last)}`;
  };

  const handleExportExcel = () => {
    if (!validateExport()) return;
    exportExcel({ ...billInfo, billTitle: getDynamicBillTitle(), employees });
    showToast("Excel export complete", "success");
  };

  const handleExportPdf = () => {
    if (!validateExport()) return;
    exportPdf({ ...billInfo, billTitle: getDynamicBillTitle(), employees });
    showToast("PDF export complete", "success");
  };

  return (
    <div className="app-container">
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.type === 'error' ? <AlertCircle size={20} color="var(--danger)" /> : <CheckCircle size={20} color="var(--success)" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      <div className="app-header" style={{ justifyContent: 'center', position: 'relative' }}>
        <h1 className="header-title" style={{ textAlign: 'center', margin: '0 auto' }}>DA Arrear Calculation Sheet</h1>
        <button className="btn btn-danger btn-sm" onClick={clearAllData} title="Clear All Data" style={{ position: 'absolute', right: 0 }}>
          Reset Data
        </button>
      </div>

      <div className="glass-card fade-in-up">
        <h2 className="card-title"><Settings size={20} /> Bill Settings</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="form-grid-2col">
            <div className="form-group">
              <label>Institution / School Name *</label>
              <input type="text" className={`form-input text-uppercase ${touchedSettings.schoolName && !billInfo.schoolName.trim() ? 'input-error' : ''}`} placeholder="ENTER SCHOOL NAME" value={billInfo.schoolName} onChange={e => setBillInfo({ ...billInfo, schoolName: e.target.value.toUpperCase() })} onBlur={() => handleSettingBlur('schoolName')} />
              {touchedSettings.schoolName && !billInfo.schoolName.trim() && <span className="error-text"><AlertCircle size={12} /> School Name is required</span>}
            </div>
            <div className="form-group">
              <label>G.O. Details *</label>
              <input type="text" className={`form-input text-uppercase ${touchedSettings.goDetails && !billInfo.goDetails.trim() ? 'input-error' : ''}`} placeholder="G.O.(MS) NO:132, DATED 12.03.2024" value={billInfo.goDetails} onChange={e => setBillInfo({ ...billInfo, goDetails: e.target.value.toUpperCase() })} onBlur={() => handleSettingBlur('goDetails')} />
              {touchedSettings.goDetails && !billInfo.goDetails.trim() && <span className="error-text"><AlertCircle size={12} /> G.O. Details are required</span>}
            </div>
          </div>
          
          <div className="form-grid-3col">
            <div className="form-group">
              <label>New Due DA % (Current) *</label>
              <input type="number" className={`form-input ${touchedSettings.globalDuePercent && (billInfo.globalDuePercent === "" || billInfo.globalDuePercent === null) ? 'input-error' : ''}`} placeholder="60" value={billInfo.globalDuePercent} onChange={e => setBillInfo({ ...billInfo, globalDuePercent: e.target.value === "" ? "" : Number(e.target.value) })} onBlur={() => handleSettingBlur('globalDuePercent')} />
              {touchedSettings.globalDuePercent && (billInfo.globalDuePercent === "" || billInfo.globalDuePercent === null) && <span className="error-text"><AlertCircle size={12} /> Due DA % is required</span>}
            </div>
            <div className="form-group">
              <label>Old Drawn DA % (Previous) *</label>
              <input type="number" className={`form-input ${touchedSettings.globalDrawnPercent && (billInfo.globalDrawnPercent === "" || billInfo.globalDrawnPercent === null) ? 'input-error' : ''}`} placeholder="58" value={billInfo.globalDrawnPercent} onChange={e => setBillInfo({ ...billInfo, globalDrawnPercent: e.target.value === "" ? "" : Number(e.target.value) })} onBlur={() => handleSettingBlur('globalDrawnPercent')} />
              {touchedSettings.globalDrawnPercent && (billInfo.globalDrawnPercent === "" || billInfo.globalDrawnPercent === null) && <span className="error-text"><AlertCircle size={12} /> Drawn DA % is required</span>}
            </div>
            <div className="form-group">
              <label>Available Months (Pick & Add)</label>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input type="month" className="form-input" style={{ flex: 1 }} value={monthInput} onChange={e => setMonthInput(e.target.value)} />
                <button type="button" className="btn btn-primary" onClick={handleAddAvailableMonth} style={{ padding: '0.5rem 1.5rem' }}>Add</button>
              </div>
              <div className="month-badges">
                {billInfo.availableMonths.length === 0 && <span className="muted-text" style={{ fontSize: '0.875rem' }}>No months added. Select a month above and click Add.</span>}
                {billInfo.availableMonths.map(m => (
                  <span key={m} className="month-badge">{m} <button onClick={() => handleRemoveAvailableMonth(m)} title="Remove Month"><X size={12} /></button></span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card fade-in-up" style={{ animationDelay: '0.1s', maxWidth: '100%', overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h2 className="card-title" style={{ margin: 0 }}><Calculator size={20} /> Employees List ({employees.length})</h2>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button className="btn btn-success" onClick={handleExportExcel} disabled={employees.length === 0}><FileSpreadsheet size={18} /> Export Excel</button>
            <button className="btn btn-primary" onClick={handleExportPdf} disabled={employees.length === 0}><Download size={18} /> Export PDF</button>
            <button className="btn btn-gradient" onClick={() => setIsReorderModalOpen(true)} disabled={employees.length === 0}><Users size={18} /> Arrange Seniority</button>
            <button className="btn btn-primary btn-glow" onClick={openAddModal}><Plus size={18} /> Add Employee</button>
          </div>
        </div>

        {employees.length === 0 ? (
          <div className="empty-state"><Users size={48} opacity={0.5} /><p>No employees added yet. Click "Add Employee" to begin.</p></div>
        ) : (
          <>
            <div className="table-container">
              <table className="styled-table" style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                <thead>
                  <tr>
                    <th rowSpan="2" style={{ textAlign: 'center', borderRight: '1px solid #E5E7EB' }}>S.NO</th>
                    <th rowSpan="2" style={{ borderRight: '1px solid #E5E7EB' }}>NAME & Designation</th>
                    <th rowSpan="2" style={{ textAlign: 'center' }}>Basic<br />Pay Rs</th>
                    <th rowSpan="2" style={{ textAlign: 'center', borderRight: '1px solid #E5E7EB' }}>MONTH<br />YEAR</th>
                    <th style={{ textAlign: 'center' }}>Due</th>
                    <th style={{ textAlign: 'center', borderRight: '1px solid #E5E7EB' }}>Drawn</th>
                    <th rowSpan="2" style={{ textAlign: 'center' }}>DIFFERENCE<br />AMOUNT</th>
                    <th rowSpan="2" style={{ textAlign: 'center' }}>GROSS<br />AMOUNT</th>
                    <th rowSpan="2" style={{ textAlign: 'center' }}>CPS<br />DEDU 10%</th>
                    <th rowSpan="2" style={{ textAlign: 'center' }}>NET<br />AMOUNT</th>
                    <th rowSpan="2" style={{ textAlign: 'center', borderLeft: '1px solid #E5E7EB' }}>Actions</th>
                  </tr>
                  <tr>
                    <th style={{ textAlign: 'center', backgroundColor: 'rgba(255,255,255,0.4)' }}>DA %</th>
                    <th style={{ textAlign: 'center', backgroundColor: 'rgba(255,255,255,0.4)', borderRight: '1px solid #E5E7EB' }}>DA %</th>
                  </tr>
                </thead>
                <tbody>
                  {currentEmployees.map((emp, index) => {
                    let empTotals = { due: 0, drawn: 0, diff: 0, gross: 0, cps: 0, net: 0 };
                    const numRows = Math.max(1, emp.months.length);

                    return (
                      <React.Fragment key={emp.id}>
                        {emp.months.length === 0 ? (
                          <tr>
                            <td style={{ textAlign: 'center', borderRight: '1px solid #E5E7EB' }}>{(currentPage - 1) * itemsPerPage + index + 1}</td>
                            <td style={{ borderRight: '1px solid #E5E7EB' }} className="text-uppercase">{emp.name}</td>
                            <td colSpan="9" style={{ textAlign: 'center' }}>No months selected</td>
                          </tr>
                        ) : (
                          emp.months.map((m, mIdx) => {
                            const due = Math.round((m.basicPay * m.duePercent) / 100);
                            const drawn = Math.round((m.basicPay * m.drawnPercent) / 100);
                            const diff = due - drawn;
                            const cps = emp.isCps ? Math.round(diff * 0.1) : 0;
                            const net = diff - cps;

                            empTotals.due += due;
                            empTotals.drawn += drawn;
                            empTotals.diff += diff;
                            empTotals.gross += diff;
                            empTotals.cps += cps;
                            empTotals.net += net;

                            return (
                              <tr key={mIdx} className="table-row-hover">
                                {mIdx === 0 && (
                                  <>
                                    <td rowSpan={numRows + 1} style={{ verticalAlign: 'middle', textAlign: 'center', borderRight: '1px solid #E5E7EB', fontWeight: 'bold' }}>
                                      {(currentPage - 1) * itemsPerPage + index + 1}
                                    </td>
                                    <td rowSpan={numRows + 1} style={{ verticalAlign: 'middle', borderRight: '1px solid #E5E7EB' }}>
                                      <div className="employee-details text-uppercase">
                                        <span className="employee-name">{emp.name}</span>
                                        <span style={{ color: 'var(--secondary)', fontWeight: '600' }}>{emp.designation}</span>
                                        <span className="muted-text">{emp.level} | ID: {emp.empId}</span>
                                      </div>
                                    </td>
                                  </>
                                )}
                                <td style={{ textAlign: 'center', fontWeight: '500' }}>{m.basicPay}</td>
                                <td style={{ textAlign: 'center', borderRight: '1px solid #E5E7EB' }}>{m.monthStr}</td>
                                <td style={{ textAlign: 'right' }}>{due} <span style={{ fontSize: '0.65rem', color: '#6b7280' }}>({m.duePercent}%)</span></td>
                                <td style={{ textAlign: 'right', borderRight: '1px solid #E5E7EB' }}>{drawn} <span style={{ fontSize: '0.65rem', color: '#6b7280' }}>({m.drawnPercent}%)</span></td>
                                <td style={{ textAlign: 'right', fontWeight: '500' }}>{diff}</td>
                                <td style={{ textAlign: 'right', fontWeight: '500' }}>{diff}</td>
                                <td style={{ textAlign: 'right', color: 'var(--danger)' }}>{cps}</td>
                                <td style={{ textAlign: 'right', fontWeight: 'bold', color: 'var(--primary-dark)' }}>{net}</td>
                                {mIdx === 0 && (
                                  <td rowSpan={numRows + 1} style={{ verticalAlign: 'middle', textAlign: 'center', borderLeft: '1px solid #E5E7EB' }}>
                                    <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center' }}>
                                      <button className="btn-icon btn-icon-primary" onClick={() => openEditModal(emp)} title="Edit"><Edit2 size={16} /></button>
                                      <button className="btn-icon btn-icon-danger" onClick={() => removeEmployee(emp.id)} title="Remove"><Trash2 size={16} /></button>
                                    </div>
                                  </td>
                                )}
                              </tr>
                            );
                          })
                        )}
                        {/* Employee Total Row */}
                        {emp.months.length > 0 && (
                          <tr className="total-row">
                            <td colSpan="2" style={{ textAlign: 'right', borderRight: '1px solid rgba(255,255,255,0.3)' }}>TOTAL</td>
                            <td style={{ textAlign: 'right' }}>{empTotals.due}</td>
                            <td style={{ textAlign: 'right', borderRight: '1px solid rgba(255,255,255,0.3)' }}>{empTotals.drawn}</td>
                            <td style={{ textAlign: 'right' }}>{empTotals.diff}</td>
                            <td style={{ textAlign: 'right' }}>{empTotals.gross}</td>
                            <td style={{ textAlign: 'right', color: 'var(--danger)' }}>{empTotals.cps}</td>
                            <td style={{ textAlign: 'right', color: 'var(--primary-dark)' }}>{empTotals.net}</td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pagination" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1.5rem', background: 'rgba(255,255,255,0.5)', padding: '0.75rem 1.5rem', borderRadius: '12px' }}>
              <div style={{ fontWeight: '600', color: 'var(--text-muted)' }}>
                Showing {currentEmployees.length} of {employees.length} Employees
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <button className="btn" style={{ padding: '0.5rem 1rem' }} disabled={currentPage === 1} onClick={() => setCurrentPage(prev => prev - 1)}>Previous</button>
                <span style={{ fontWeight: 'bold', color: 'var(--primary-dark)' }}>Page {currentPage} of {totalPages}</span>
                <button className="btn" style={{ padding: '0.5rem 1rem' }} disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => prev + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {isReorderModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content fade-in-up" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3><Users size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> ARRANGE SENIORITY</h3>
              <button type="button" className="btn-icon" onClick={() => setIsReorderModalOpen(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <p className="muted-text" style={{ marginBottom: '1rem' }}>Drag and drop employees to reorder them for exports.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '60vh', overflowY: 'auto', paddingRight: '0.5rem' }}>
                {employees.map((emp, index) => (
                  <div
                    key={emp.id}
                    draggable
                    onDragStart={(e) => { setDraggedIndex(index); e.dataTransfer.effectAllowed = 'move'; }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedIndex === null || draggedIndex === index) return;
                      const newEmployees = [...employees];
                      const draggedEmp = newEmployees[draggedIndex];
                      newEmployees.splice(draggedIndex, 1);
                      newEmployees.splice(index, 0, draggedEmp);
                      setEmployees(newEmployees);
                      setDraggedIndex(null);
                    }}
                    onDragEnd={() => setDraggedIndex(null)}
                    style={{
                      padding: '1rem',
                      background: 'rgba(255,255,255,0.8)',
                      border: '1px solid #E5E7EB',
                      borderRadius: '8px',
                      cursor: 'grab',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      opacity: draggedIndex === index ? 0.5 : 1,
                      transition: 'opacity 0.2s'
                    }}
                  >
                    <div style={{ cursor: 'grab', color: '#9CA3AF', fontSize: '1.5rem', lineHeight: 1 }}>≡</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 'bold', textTransform: 'uppercase' }}>{emp.name}</div>
                      <div style={{ fontSize: '0.85rem', color: '#6B7280', textTransform: 'uppercase' }}>{emp.designation}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-footer" style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={() => setIsReorderModalOpen(false)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content fade-in-up">
            <div className="modal-header">
              <h3>{editingEmpId ? 'EDIT EMPLOYEE' : 'ADD EMPLOYEE'}</h3>
              <button type="button" className="btn-icon" onClick={() => setIsModalOpen(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>Employee Name *</label>
                  <input type="text" className="form-input text-uppercase" placeholder="JOHN DOE" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value.toUpperCase() })} />
                </div>
                <div className="form-group">
                  <label>Designation *</label>
                  <input type="text" className="form-input text-uppercase" placeholder=" B.T ASST" value={formData.designation} onChange={e => setFormData({ ...formData, designation: e.target.value.toUpperCase() })} />
                </div>
                <div className="form-group">
                  <label>Level / Scale of Pay *</label>
                  <input type="text" className="form-input text-uppercase" placeholder="LEVEL 16 (36400-134200)" value={formData.level} onChange={e => setFormData({ ...formData, level: e.target.value.toUpperCase() })} />
                </div>
                <div className="form-group">
                  <label>Employee ID (IFHRMS) *</label>
                  <input type="text" className="form-input" placeholder="1234567890" value={formData.empId} onChange={e => setFormData({ ...formData, empId: e.target.value.replace(/[^0-9]/g, '') })} />
                </div>
                <div className="form-group">
                  <label>Basic Pay (Duty Pay)</label>
                  <input type="number" className="form-input" placeholder="64000" value={formData.defaultBasicPay} onChange={handleDefaultPayChange} />
                </div>
                <div className="form-group">
                  <label>Deductions</label>
                  <label className="checkbox-group mt-2">
                    <input type="checkbox" checked={formData.isCps} onChange={e => setFormData({ ...formData, isCps: e.target.checked })} />
                    <span style={{ fontWeight: 600 }}>Apply 10% CPS Deduction</span>
                  </label>
                </div>
              </div>

              <div className="month-picker-section">
                <h4 style={{ color: 'var(--primary-dark)', fontSize: '1.1rem', marginBottom: '0.5rem' }}>Select & Configure Months</h4>
                <p className="muted-text" style={{ fontSize: '0.875rem', marginBottom: '1.25rem' }}>Check the months applicable for this employee. You can independently edit the Basic Pay or DA% for specific months below.</p>
                {billInfo.availableMonths.length === 0 ? (
                  <div className="empty-state" style={{ padding: '1rem' }}><p>No available months configured. Please add months in the Bill Settings first.</p></div>
                ) : (
                  <div className="month-list-table shadow-sm">
                    <div className="ml-header">
                      <div>Select Month</div>
                      <div>Basic Pay (Rs) *</div>
                      <div>Due DA % *</div>
                      <div>Drawn DA % *</div>
                    </div>
                    {billInfo.availableMonths.map(m => {
                      const data = formData.months[m] || { selected: false, basicPay: "", duePercent: billInfo.globalDuePercent, drawnPercent: billInfo.globalDrawnPercent };
                      return (
                        <div key={m} className={`ml-row ${data.selected ? 'selected' : ''}`}>
                          <div>
                            <label className="checkbox-group" style={{ fontWeight: data.selected ? 'bold' : 'normal', color: data.selected ? 'var(--primary-dark)' : 'inherit' }}>
                              <input type="checkbox" checked={data.selected} onChange={e => handleMonthChange(m, 'selected', e.target.checked)} />
                              {m}
                            </label>
                          </div>
                          <div>
                            <input type="number" className="form-input" disabled={!data.selected} value={data.basicPay} onChange={e => handleMonthChange(m, 'basicPay', e.target.value)} style={{ width: '100%', borderColor: data.selected && !data.basicPay ? 'var(--danger)' : '' }} placeholder="Basic Pay" />
                          </div>
                          <div>
                            <input type="number" className="form-input" disabled={!data.selected} value={data.duePercent} onChange={e => handleMonthChange(m, 'duePercent', e.target.value)} style={{ width: '100%', borderColor: data.selected && !data.duePercent ? 'var(--danger)' : '' }} placeholder="Due %" />
                          </div>
                          <div>
                            <input type="number" className="form-input" disabled={!data.selected} value={data.drawnPercent} onChange={e => handleMonthChange(m, 'drawnPercent', e.target.value)} style={{ width: '100%', borderColor: data.selected && !data.drawnPercent ? 'var(--danger)' : '' }} placeholder="Drawn %" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-danger" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={handleSaveEmployee}>Save Employee</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmDialog.isOpen && (
        <div className="modal-overlay" style={{ zIndex: 10000 }}>
          <div className="modal-content fade-in-up" style={{ maxWidth: '400px', padding: '2rem', textAlign: 'center' }}>
            <AlertCircle size={48} color="var(--danger)" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ marginBottom: '1rem', color: 'var(--text-main)' }}>Confirm Action</h3>
            <p className="muted-text" style={{ marginBottom: '2rem' }}>{confirmDialog.message}</p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button className="btn" style={{ background: '#e2e8f0', color: '#1e293b' }} onClick={() => setConfirmDialog({ isOpen: false, message: '', onConfirm: null })}>Cancel</button>
              <button className="btn btn-danger" onClick={confirmDialog.onConfirm}>Yes, Proceed</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
