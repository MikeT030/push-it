import PageLayoutPanel from "@/components/admin/PageLayoutPanel";
import HierarchyPreview from "@/components/admin/hierarchy/HierarchyPreview";
import FrozenProductionPages from "@/components/admin/hierarchy/FrozenProductionPages";
import { useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowLeft, Shield, Download, Users, Target } from "lucide-react";
import { format, subDays } from "date-fns";
import { Button } from "@/components/ui/button";
import LeaderboardPodium from "@/components/LeaderboardPodium";
import GroupLineChartGoalCard from "@/components/GroupLineChartGoalCard";
import GroupMountainGoalCard from "@/components/GroupMountainGoalCard";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useAuth } from "@/contexts/AuthContext";
import ThemePanel from "@/components/admin/ThemePanel";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import PlayerCard from "@/components/PlayerCard";
import DemoBottomNav from "@/components/DemoBottomNav";
import DailySection from "@/components/DailySection";
import CalendarSection from "@/components/CalendarSection";
import { getAvatarById } from "@/data/avatars";
import { useDemoNav, setDemoNavEnabled } from "@/hooks/useDemoNav";
import { useGroupUserProgress, useGroupEntries } from "@/hooks/useGroupData";
import InsightsCard from "@/components/InsightsCard";
import DemoAccountsCard from "@/components/DemoAccountsCard";
import DemoDisciplines from "@/components/admin/disciplines/DemoDisciplines";
import DemoWePush from "@/components/admin/disciplines/DemoWePush";
import DemoAccordion from "@/components/admin/DemoAccordion";
import DemoWelcome from "@/components/admin/DemoWelcome";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import DemoWhatsNew from "@/components/admin/DemoWhatsNew";
import KettlebellFeaturePanel from "@/components/admin/KettlebellFeaturePanel";
import { DEFAULT_MINUTE_FACTOR } from "@/lib/demoDisciplines";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import smallCircleIcon from "@/assets/small-circle-icon-2.svg";

const AdminPage = () => {
  const { isAdmin, loading } = useIsAdmin();
  const { user } = useAuth();
  const navigate = useNavigate();
  const demoNavActive = useDemoNav();
  const [demoMinuteFactor, setDemoMinuteFactor] = useState(DEFAULT_MINUTE_FACTOR);
  const [welcomeDemoOpen, setWelcomeDemoOpen] = useState(false);

  const progressQuery = useGroupUserProgress();
  const entriesQuery = useGroupEntries();
  const realAllEntries = entriesQuery.data || [];

  const realStats = useMemo(() => {
    const progress = progressQuery.data || [];
    const cutoff = format(subDays(new Date(), 30), "yyyy-MM-dd");
    const activeIds = new Set<string>();
    realAllEntries.forEach((e: any) => {
      if (e.date >= cutoff && e.count > 0) activeIds.add(e.user_id);
    });
    const activeUsers = progress.filter((u: any) => activeIds.has(u.user_id));
    const totalPushups = progress.reduce((sum: number, u: any) => sum + u.total_pushups, 0);
    const avgProgress =
      activeUsers.length > 0
        ? activeUsers.reduce((sum: number, u: any) => sum + u.progress_percent, 0) / activeUsers.length
        : 0;
    const activeUserCount = activeIds.size;
    return {
      totalPushups,
      avgProgress,
      activeUserCount,
      groupGoal: activeUserCount * 82 * 365,
    };
  }, [progressQuery.data, realAllEntries]);





  const handleBackup = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("push_up_entries")
      .select("id, user_id, date, count, created_at, updated_at")
      .eq("user_id", user.id)
      .order("date", { ascending: true });
    if (error) {
      toast.error("Failed to export data");
      return;
    }
    if (!data || data.length === 0) {
      toast.info("No push-up entries to export");
      return;
    }
    const headers = ["id", "user_id", "date", "count", "created_at", "updated_at"];
    const csvContent = [
      headers.join(","),
      ...data.map((row) => headers.map((h) => `"${row[h as keyof typeof row] ?? ""}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pushups_backup_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${data.length} entries`);
  };

  const handleUsersBackup = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("profiles")
      .select("id, display_name, yearly_goal, created_at, updated_at")
      .eq("id", user.id)
      .order("created_at", { ascending: true });
    if (error) {
      toast.error("Failed to export users data");
      return;
    }
    if (!data || data.length === 0) {
      toast.info("No profile to export");
      return;
    }
    const headers = ["id", "display_name", "yearly_goal", "created_at", "updated_at"];
    const csvContent = [
      headers.join(","),
      ...data.map((row) => headers.map((h) => `"${row[h as keyof typeof row] ?? ""}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `profile_backup_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported your profile`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/profile" replace />;
  }

  const demoAvatar = getAvatarById("kangaroo");

  return (
    <div className="min-h-screen bg-background pb-[calc(8rem_+_env(safe-area-inset-bottom,0px))] safe-top">
      <div className="page-container pt-12">
        <div className="mb-2 -ml-2 -mt-10 animate-fade-in">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/profile")}
            className="h-10 w-10 border border-white text-white hover:bg-white hover:text-black active:bg-white active:text-black"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </div>
        <header className="mb-8 animate-fade-in">
          <h1 className="text-4xl font-black text-foreground tracking-tight">
            Admin
          </h1>
          <p className="text-lg text-muted-foreground mt-1">
            Restricted area
          </p>
        </header>

        <div className="bg-card/40 backdrop-blur-xl border border-border/50 rounded-2xl p-4 animate-slide-up">


          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-5 h-5 text-primary" />
            <h2 className="text-lg text-foreground font-semibold">Welcome, admin</h2>
          </div>
          <p className="text-muted-foreground text-sm">
            This is the admin area. Admin tools and controls will live here.
          </p>
        </div>

        <ThemePanel />
        <PageLayoutPanel />

        <KettlebellFeaturePanel />

        <DemoAccountsCard />

        {/* Backups Card */}
        <div className="bg-card/40 rounded-2xl p-4 mt-6 animate-slide-up pt-[10px] pb-[10px] mb-[10px] px-4 border border-[#3B404F]" style={{ animationDelay: "0.03s" }}>
          <h2 className="text-lg text-foreground font-semibold mb-4">Backups</h2>
          <div className="flex flex-col gap-3">
            <Button variant="outline" onClick={handleBackup} className="w-full h-12 bg-[#0ABAB5]/10 border-[#0ABAB5] text-[#0ABAB5] hover:bg-[#0ABAB5] hover:text-white active:bg-[#0ABAB5]/25 active:text-white">
              <Download className="w-4 h-4 mr-2" />
              Push Ups Backup
            </Button>
            <Button variant="outline" onClick={handleUsersBackup} className="w-full h-12 bg-[#0ABAB5]/10 border-[#0ABAB5] text-[#0ABAB5] hover:bg-[#0ABAB5] hover:text-white active:bg-[#0ABAB5]/25 active:text-white">
              <Users className="w-4 h-4 mr-2" />
              Users Backup
            </Button>
          </div>
        </div>

        {/* Recalibrate Your Goal */}
        <div className="bg-card/40 rounded-2xl mt-6 animate-slide-up pt-[10px] pb-[10px] mb-[10px] px-4 border border-[#3B404F]" style={{ animationDelay: "0.034s" }}>
          <Button
            variant="outline"
            onClick={() => navigate("/welcome-recalibrate")}
            className="w-full h-12 bg-[#0ABAB5]/10 border-[#0ABAB5] text-[#0ABAB5] hover:bg-[#0ABAB5] hover:text-white active:bg-[#0ABAB5]/25 active:text-white"
          >
            <Target className="w-4 h-4 mr-2" />
            Recalibrate Your Goal
          </Button>
        </div>

        {/* Welcome */}

        <div className="bg-card/40 rounded-2xl mt-6 animate-slide-up pt-[10px] pb-[10px] mb-[10px] px-4 border border-[#3B404F]" style={{ animationDelay: "0.035s" }}>
          <Button
            variant="outline"
            onClick={() => setWelcomeDemoOpen(true)}
            className="w-full h-12 bg-[#0ABAB5]/10 border-[#0ABAB5] text-[#0ABAB5] hover:bg-[#0ABAB5] hover:text-white active:bg-[#0ABAB5]/25 active:text-white"
          >
            <Target className="w-4 h-4 mr-2" />
            Welcome
          </Button>
        </div>

        <Dialog open={welcomeDemoOpen} onOpenChange={setWelcomeDemoOpen}>
          <DialogContent className="max-h-[85dvh] overflow-y-auto">
            <DialogTitle>Welcome demo</DialogTitle>
            <DialogDescription>Preview only — your real goal will not change. Nothing is saved.</DialogDescription>
            <DemoWelcome />
          </DialogContent>
        </Dialog>


        {/* Past Challenges */}
        <div className="bg-card/40 rounded-2xl mt-6 animate-slide-up pt-[10px] pb-[10px] mb-[10px] px-4 border border-[#3B404F]" style={{ animationDelay: "0.037s" }}>
          <Button
            variant="outline"
            onClick={() => navigate("/past-challenges")}
            className="w-full h-12 bg-[#0ABAB5]/10 border-[#0ABAB5] text-[#0ABAB5] hover:bg-[#0ABAB5] hover:text-white active:bg-[#0ABAB5]/25 active:text-white"
          >
            <Target className="w-4 h-4 mr-2" />
            Past Challenges
          </Button>
        </div>

        {/* Demo H1 Headline Section */}
        <DemoAccordion
          value="demo-h1"
          title="Demo H1 Headline"
          description="Sandbox copy of the main page headline. Edit it here before rolling changes out to all users."
          animationDelay="0.0385s"
        >
          <div className="flex items-center gap-3">
            <img src={smallCircleIcon} alt="" className="w-7 h-7" />
            <h1 className="text-4xl font-black text-foreground tracking-tight pt-0">
              You Push
            </h1>
          </div>
          <p className="text-lg text-muted-foreground mt-1">
            {format(new Date(), "EEEE, dd.MM.yyyy")}
          </p>
        </DemoAccordion>

        {/* Demo Insights Panel Button */}
        <DemoAccordion
          value="demo-insights-panel"
          title="Demo Insights Panel Button"
          description="Sandbox copy of the insights panel button. Edit it here before rolling changes out to all users."
          animationDelay="0.038s"
        >
          <InsightsCard demo />
        </DemoAccordion>

        {/* Demo Your Insights Card */}
        <div className="mt-6 animate-slide-up" style={{ animationDelay: "0.03s" }}>
          <Accordion type="single" collapsible>
            <AccordionItem value="demo-insights" className="border-none">
              <AccordionTrigger className="hover:no-underline py-2">
                <div className="text-left">
                  <h2 className="text-lg text-foreground font-semibold">
                    Demo Your Insights
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Sandbox copy of the Your Insights card. Edit it here before rolling
                    changes out to all users.
                  </p>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <InsightsCard
                  userId="2daf5b5e-d8fb-4677-9276-bd42337a2a95"
                  allEntries={realAllEntries}
                />
                <div className="mt-4 space-y-4">
                  <InsightsCard
                    userId="2daf5b5e-d8fb-4677-9276-bd42337a2a95"
                    allEntries={realAllEntries}
                    colorVariant="purple"
                  />
                  <InsightsCard
                    userId="2daf5b5e-d8fb-4677-9276-bd42337a2a95"
                    allEntries={realAllEntries}
                    colorVariant="magenta"
                  />
                  <InsightsCard
                    userId="2daf5b5e-d8fb-4677-9276-bd42337a2a95"
                    allEntries={realAllEntries}
                    colorVariant="amber"
                  />
                  <InsightsCard
                    userId="2daf5b5e-d8fb-4677-9276-bd42337a2a95"
                    allEntries={realAllEntries}
                    colorVariant="crimson"
                  />
                  <InsightsCard
                    userId="2daf5b5e-d8fb-4677-9276-bd42337a2a95"
                    allEntries={realAllEntries}
                    colorVariant="emerald"
                  />
                  <InsightsCard
                    userId="2daf5b5e-d8fb-4677-9276-bd42337a2a95"
                    allEntries={realAllEntries}
                  />
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>


        {/* Welcome V2 preview */}
        <div className="mt-6 animate-slide-up" style={{ animationDelay: "0.032s" }}>
          <Button
            variant="outline"
            onClick={() => navigate("/welcome-v2")}
            className="w-full h-12 bg-[#0ABAB5]/10 border-[#0ABAB5] text-[#0ABAB5] hover:bg-[#0ABAB5] hover:text-white active:bg-[#0ABAB5]/25 active:text-white"
          >
            Adjust Goal. 30k hit
          </Button>
        </div>

        {/* Demo Group Goal Card */}
        <DemoAccordion
          value="demo-group-goal-card"
          title="Demo Group Goal Card"
          description="Sandbox copy of the We Push Goal card. Edit it here before rolling changes out to all users."
          animationDelay="0.035s"
        >
          <GroupMountainGoalCard
            totalPushUps={realStats.totalPushups}
            groupGoal={realStats.groupGoal}
            progressPercent={realStats.avgProgress}
            allEntries={realAllEntries}
            year={new Date().getFullYear()}
            memberCount={realStats.activeUserCount}
          />
        </DemoAccordion>


        {/* Demo Leaderboard List */}
        <DemoAccordion
          value="demo-leaderboard"
          title="Demo Leaderboard List"
          animationDelay="0.045s"
        >
          <LeaderboardPodium
            users={[
              { user_id: "demo-1", display_name: "MichiPU", avatar_url: "tiger", total_pushups: 17352, yearly_goal: 44000, progress_percent: 39, days_logged: 120, streak: 42, avg_pushups: 145 },
              { user_id: "demo-2", display_name: "FoxFit", avatar_url: "fox", total_pushups: 14210, yearly_goal: 30000, progress_percent: 47, days_logged: 110, streak: 28, avg_pushups: 129 },
              { user_id: "demo-3", display_name: "PandaPower", avatar_url: "panda", total_pushups: 12880, yearly_goal: 38000, progress_percent: 34, days_logged: 105, streak: 19, avg_pushups: 123 },
              { user_id: "demo-4", display_name: "KangaKing", avatar_url: "kangaroo", total_pushups: 11540, yearly_goal: 30000, progress_percent: 38, days_logged: 98, streak: 14, avg_pushups: 118 },
              { user_id: "demo-5", display_name: "WolfWarrior", avatar_url: "wolf", total_pushups: 9820, yearly_goal: 36000, progress_percent: 27, days_logged: 92, streak: 11, avg_pushups: 107 },
              { user_id: "demo-6", display_name: "BearBeast", avatar_url: "bear", total_pushups: 8430, yearly_goal: 30000, progress_percent: 28, days_logged: 84, streak: 7, avg_pushups: 100 },
              { user_id: "demo-7", display_name: "LionLift", avatar_url: "lion", total_pushups: 6710, yearly_goal: 30000, progress_percent: 22, days_logged: 70, streak: 4, avg_pushups: 96 },
            ]}
          />
        </DemoAccordion>




        {/* Demo Player Card */}
        <DemoAccordion
          value="demo-player-card"
          title="Demo Player Card"
          description="Sandbox copy of the Player Card. Edit it here before rolling changes out to all users."
          animationDelay="0.05s"
        >
          <div className="py-4">
            <PlayerCard
              displayName="MichiPU"
              avatar={demoAvatar}
              totalPushUps={17352}
              yearlyGoal={30000}
              currentStreak={148}
              weeklyAverage={117}
              yearProgress={58}
              daysWithEntries={148}
            />
          </div>
        </DemoAccordion>

        {/* Demo Welcome */}
        <DemoAccordion
          value="demo-welcome"
          title="Demo Welcome"
          description="Sandbox copy of the welcome flow with a kettlebell goal. Nothing is saved."
          animationDelay="0.068s"
          keepMounted
        >
          <DemoWelcome />
        </DemoAccordion>

        {/* Demo – What's new */}
        <DemoAccordion
          value="demo-whats-new"
          title="Demo – What's new"
          description="Feature teaser overlay for kettlebell training and the new themes. Theme choices save to your account."
          animationDelay="0.069s"
          keepMounted
        >
          <DemoWhatsNew />
        </DemoAccordion>

        <DemoAccordion value="demo-hierarchy" title="Demo – Hierarchy redesign" description="Read-only real-data previews. Your workouts and goals cannot change here.">
          {(open) => open ? <HierarchyPreview /> : null}
        </DemoAccordion>

        <DemoAccordion value="saved-production" title="Saved – Production pages" description="Frozen You Push and We Push designs from 2 January 2027. Visual references only.">
          {(open) => open ? <FrozenProductionPages /> : null}
        </DemoAccordion>

        {/* Demo – Disciplines */}
        <DemoAccordion
          value="demo-disciplines"
          title="Demo – Disciplines"
          description="Sandbox for a second discipline. Demo data only lives on this screen."
          animationDelay="0.07s"
          keepMounted
        >
          <DemoDisciplines factor={demoMinuteFactor} onFactorChange={setDemoMinuteFactor} />
        </DemoAccordion>

        {/* Demo – We Push */}
        <DemoAccordion
          value="demo-we-push"
          title="Demo – We Push"
          description="Sandbox for push-ups and kettlebell in the group view. Demo data only lives on this screen."
          animationDelay="0.072s"
          keepMounted
        >
          {(open) => (
            <DemoWePush factor={demoMinuteFactor} open={open} />
          )}
        </DemoAccordion>

        {/* Demo Daily Section */}
        <DemoAccordion
          value="demo-daily"
          title="Demo Daily Section"
          description="Sandbox copy of the Daily Section. Edit it here before rolling changes out to all users."
          animationDelay="0.075s"
        >
          <DailySection />
        </DemoAccordion>

        {/* Demo Calendar Section */}
        <DemoAccordion
          value="demo-calendar"
          title="Demo Calendar"
          description="Sandbox copy of the Calendar. Edit it here before rolling changes out to all users."
          animationDelay="0.09s"
        >
          <CalendarSection />
        </DemoAccordion>

        {/* Demo Bottom Navigation */}
        <DemoAccordion
          value="demo-bottom-nav"
          title="Demo Bottom Navigation"
          description="Sandbox copy of the bottom nav. Edit it here before rolling changes out to all users."
          animationDelay="0.1s"
        >
          <Button
            onClick={() => setDemoNavEnabled(!demoNavActive)}
            variant={demoNavActive ? "destructive" : "default"}
            className="mb-4 w-full"
          >
            {demoNavActive ? "Deactivate Demo Nav" : "Activate Demo Nav"}
          </Button>
          <div className="py-4">
            <DemoBottomNav />
          </div>
        </DemoAccordion>
      </div>

      {demoNavActive && (
        <div className="fixed bottom-0 left-0 right-0 z-50">
          <DemoBottomNav />
        </div>
      )}
    </div>
  );
};

export default AdminPage;
