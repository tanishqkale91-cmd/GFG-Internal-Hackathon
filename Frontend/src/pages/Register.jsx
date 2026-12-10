import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser } from "../services/api";
import { ShieldCheck, User, Mail, LockKeyhole, ArrowRight } from "lucide-react";

export default function Register() {
    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async (e) => {
        e.preventDefault();
        setError("");

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        setLoading(true);

        try {
            await registerUser(name, email, password);
            navigate("/login", {
                replace: true,
                state: { message: "Account created successfully! Please sign in." }
            });
        } catch (err) {
            setError(err.message || "Registration failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#092328] flex items-center justify-center p-6 relative overflow-hidden">

            <div className="absolute w-[500px] h-[500px] rounded-full bg-[#12544F]/20 blur-[120px] -top-40 -left-40" />
            <div className="absolute w-[400px] h-[400px] rounded-full bg-[#2A835F]/10 blur-[100px] -bottom-40 -right-20" />

            <div className="relative w-full max-w-md">

                <div className="flex items-center justify-center gap-3 mb-8">
                    <div className="w-12 h-12 rounded-xl bg-[#12544F] flex items-center justify-center">
                        <ShieldCheck size={27} className="text-[#8BBBB2]" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-wider text-white">
                            ROUTE<span className="text-[#8BBBB2]">GUARD</span>
                        </h1>
                        <p className="text-[10px] tracking-[3px] text-[#8BBBB2]">
                            EMERGENCY RESPONSE SYSTEM
                        </p>
                    </div>
                </div>

                <div className="bg-[#10383A] border border-[#28635D] rounded-2xl p-8 shadow-2xl">

                    <div className="mb-7">
                        <p className="text-xs tracking-[2px] text-[#8BBBB2] mb-3">
                            ACCOUNT SETUP / 02
                        </p>
                        <h2 className="text-3xl font-semibold text-white mb-2">
                            Create account.
                        </h2>
                        <p className="text-sm text-[#A5C1BB]">
                            Register to access the RouteGuard network.
                        </p>
                    </div>

                    <form onSubmit={handleRegister} className="space-y-4">

                        <div>
                            <label className="block text-xs text-[#B9D2CC] mb-2">FULL NAME</label>
                            <div className="flex items-center gap-3 bg-[#092328] border border-[#28635D] rounded-lg px-4">
                                <User size={17} className="text-[#8BBBB2]" />
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter your name"
                                    required
                                    className="w-full py-3 bg-transparent text-white outline-none text-sm placeholder:text-[#688A83]"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs text-[#B9D2CC] mb-2">EMAIL ADDRESS</label>
                            <div className="flex items-center gap-3 bg-[#092328] border border-[#28635D] rounded-lg px-4">
                                <Mail size={17} className="text-[#8BBBB2]" />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter your email"
                                    required
                                    className="w-full py-3 bg-transparent text-white outline-none text-sm placeholder:text-[#688A83]"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs text-[#B9D2CC] mb-2">PASSWORD</label>
                            <div className="flex items-center gap-3 bg-[#092328] border border-[#28635D] rounded-lg px-4">
                                <LockKeyhole size={17} className="text-[#8BBBB2]" />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Minimum 8 characters"
                                    minLength={8}
                                    required
                                    className="w-full py-3 bg-transparent text-white outline-none text-sm placeholder:text-[#688A83]"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs text-[#B9D2CC] mb-2">CONFIRM PASSWORD</label>
                            <div className="flex items-center gap-3 bg-[#092328] border border-[#28635D] rounded-lg px-4">
                                <LockKeyhole size={17} className="text-[#8BBBB2]" />
                                <input
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Re-enter your password"
                                    required
                                    className="w-full py-3 bg-transparent text-white outline-none text-sm placeholder:text-[#688A83]"
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="bg-red-500/10 border border-red-400/30 text-red-300 text-sm p-3 rounded-lg">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex items-center justify-center gap-3 bg-[#2A835F] hover:bg-[#359B70] disabled:opacity-50 text-white font-semibold py-3.5 rounded-lg transition-all"
                        >
                            {loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
                            {!loading && <ArrowRight size={18} />}
                        </button>

                    </form>

                    <div className="mt-6 text-center border-t border-[#28635D] pt-5">
                        <p className="text-sm text-[#A5C1BB]">
                            Already registered?{" "}
                            <Link to="/login" className="text-[#8BBBB2] hover:text-white font-semibold">
                                Sign in
                            </Link>
                        </p>
                    </div>

                </div>
            </div>
        </div>
    );
}
