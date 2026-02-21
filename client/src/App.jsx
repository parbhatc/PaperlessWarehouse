import { Routes, Route, NavLink } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Attendance from './pages/Attendance';
import Employees from './pages/Employees';
import Projects from './pages/Projects';
import Inspection from './pages/Inspection';

function App() {
  return (
    <div className="min-h-screen bg-industrial-dark flex flex-col">
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        theme="dark"
      />
      <header className="bg-industrial-panel border-b border-industrial-border px-4 py-3 safe-area-top">
        <h1 className="text-lg sm:text-xl font-bold text-white truncate">Paperless Warehouse</h1>
        <nav className="flex gap-2 mt-2 overflow-x-auto -mx-4 px-4 pb-1 scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <NavLink
            to="/"
            className={({ isActive }) =>
              `flex-shrink-0 min-h-[44px] inline-flex items-center px-3 py-2.5 rounded-lg font-medium text-sm sm:text-base ${isActive ? 'bg-industrial-border text-white' : 'text-gray-400 hover:text-white'}`
            }
          >
            Attendance
          </NavLink>
          <NavLink
            to="/employees"
            className={({ isActive }) =>
              `flex-shrink-0 min-h-[44px] inline-flex items-center px-3 py-2.5 rounded-lg font-medium text-sm sm:text-base ${isActive ? 'bg-industrial-border text-white' : 'text-gray-400 hover:text-white'}`
            }
          >
            Employees
          </NavLink>
          <NavLink
            to="/projects"
            className={({ isActive }) =>
              `flex-shrink-0 min-h-[44px] inline-flex items-center px-3 py-2.5 rounded-lg font-medium text-sm sm:text-base ${isActive ? 'bg-industrial-border text-white' : 'text-gray-400 hover:text-white'}`
            }
          >
            Projects
          </NavLink>
          <NavLink
            to="/inspection"
            className={({ isActive }) =>
              `flex-shrink-0 min-h-[44px] inline-flex items-center px-3 py-2.5 rounded-lg font-medium text-sm sm:text-base ${isActive ? 'bg-industrial-border text-white' : 'text-gray-400 hover:text-white'}`
            }
          >
            <span className="hidden sm:inline">Inspection Records</span>
            <span className="sm:hidden">Inspection</span>
          </NavLink>
        </nav>
      </header>
      <main className="flex-1 p-4 overflow-x-hidden">
        <Routes>
          <Route path="/" element={<Attendance />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/inspection" element={<Inspection />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
