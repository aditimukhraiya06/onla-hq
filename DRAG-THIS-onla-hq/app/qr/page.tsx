import QRCode from "qrcode";

const MENU_URL = "https://onla-coffee-shop.vercel.app/";

export default async function QrPage() {
  const dataUrl = await QRCode.toDataURL(MENU_URL, {
    width: 480,
    margin: 2,
    color: { dark: "#3b2f2a", light: "#ffffff" },
  });

  return (
    <>
      <h1>Menu QR</h1>
      <div className="card center">
        <img className="qr" src={dataUrl} alt="QR code for the ONLA menu" />
        <p className="muted">{MENU_URL}</p>
        <a href={dataUrl} download="onla-menu-qr.png">
          <button>Download PNG</button>
        </a>
      </div>
      <p className="muted center">Print it at 5 cm or bigger so customers can scan from a table.</p>
    </>
  );
}
