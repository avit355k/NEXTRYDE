
import { auth } from "@/auth";
import AdminDashboard from "@/components/AdminDashboard";
import Footer from "@/components/Footer";
import GeoUpdater from "@/components/GeoUpdater";
import Navbar from "@/components/Navbar";
import PartnerDashboard from "@/components/PartnerDashboard";
import PublicHome from "@/components/PublicHome";


import connectDb from "@/lib/db";
import { User } from "@/models/user.model";


export default async function Home() {
  const session = await auth();
  await connectDb();
  const user = session?.user?.email
    ? await User.findOne({ email: session.user.email }).lean() : null;

  return (
      <div className=" w-full min-h-screen bg-white">
        <Navbar />
        {user && <GeoUpdater userId={user._id.toString()} />}
        {session?.user.role == "partner" ?
          <PartnerDashboard /> :
          (session?.user.role == "admin" ? <AdminDashboard />
            : <PublicHome />
          )
        }

        <Footer />
      </div>
  );
}
