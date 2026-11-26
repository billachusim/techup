import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentNav from "@/components/talent/TalentNav";
import TalentLeaderboard from "@/components/talent/TalentLeaderboard";

/** /leaderboard: the public Talent leaderboard on its own page (Bill, 26 Nov 2026). */
const Leaderboard = () => (
  <div className="min-h-screen bg-background">
    <Header />
    <main className="pt-20">
      <TalentNav />
      <TalentLeaderboard />
    </main>
    <Footer />
  </div>
);

export default Leaderboard;
