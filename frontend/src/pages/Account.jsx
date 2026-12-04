import { Link } from "react-router-dom";
import { ArrowLeft, User, UserCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { AUTHOR_ROLES } from "../lib/config/navItems";
import SignatureCard from "../components/account/SignatureCard";

// Account page (step 3.3), opened from "Thông tin tài khoản" in the Header.
// Profile is read-only here (admins edit it); bulletin authors manage their
// signature.
const Account = () => {
  const { user, reloadUser } = useAuth();
  const isAuthor = AUTHOR_ROLES.includes(user?.roleCode);

  const rows = [
    ["Họ tên", user?.fullName],
    ["Tên đăng nhập", user?.username],
    ["Email", user?.email],
    ["Điện thoại", user?.phone],
    ["Chức danh", user?.titleName],
    ["Vai trò", user?.roleName],
    ["Đơn vị", user?.organizationName],
  ];

  return (
    // No min-h-screen: ContentPanel already covers the map area
    <div className="w-full bg-slate-50 px-4 py-8 text-slate-800 md:px-8 dark:bg-[#0f172a] dark:text-slate-200">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
        >
          <ArrowLeft size={16} />
          <span>Về Bản đồ</span>
        </Link>

        <div className="mt-4 flex items-center gap-3">
          <UserCircle
            size={28}
            className="text-indigo-600 dark:text-indigo-400"
          />
          <h1 className="text-2xl font-bold">Thông tin tài khoản</h1>
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#1e293b]">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <User size={18} className="text-indigo-600 dark:text-indigo-400" />
              <span>Thông tin cá nhân</span>
            </h2>
            <dl className="mt-3 divide-y divide-gray-100 text-sm dark:divide-slate-800">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
                  <dd className="text-right font-medium break-all">
                    {value || "—"}
                  </dd>
                </div>
              ))}
            </dl>
            {isAuthor && (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Muốn sửa thông tin, liên hệ Admin đơn vị.
              </p>
            )}
          </div>

          {/* Only bulletin authors sign bulletins */}
          {isAuthor && user && (
            <SignatureCard
              userId={user.id}
              hasSignature={user.hasSignature}
              onUploaded={() => reloadUser().catch(() => {})}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default Account;
