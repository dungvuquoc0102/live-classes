import Image from "next/image";

export default function Home() {
  return (
    <div>
      <h1>Hello F8</h1>
      <div className="relative aspect-5/1">
        <Image src="/slide-2.png" alt="Slide 2" fill={true} />
      </div>
    </div>
  );
}
