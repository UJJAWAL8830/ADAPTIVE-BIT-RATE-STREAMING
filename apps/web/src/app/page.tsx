// import Room from "./components/Room";
// import Upload from "./components/Upload";
import Auth from "./components/Auth";

export default function Home() {
  return (
    <div>
      {/* <Room /> */}
      {/* <Upload /> */}
      <main className="flex min-h-screen flex-col items-center justify-center p-8">
        <Auth />
      </main>
    </div>
  );
}
