import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentBoard from "@/components/TalentBoard";
import TalentNav from "@/components/talent/TalentNav";
import TalentLeaderboard from "@/components/talent/TalentLeaderboard";

/** /leaderboard: the public Talent leaderboard on its own page (Bill, 26 Nov 2026). */
const Leaderboard = () => (
  <div className="min-h-screen bg-background">
    <Header />
    <main className="pt-20">
      <TalentNav />
      <TalentLeaderboard />
      <div className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8"><TalentBoard variant="full" /></div>
    </main>
    <Footer />
  </div>
);

export default Leaderboard;
