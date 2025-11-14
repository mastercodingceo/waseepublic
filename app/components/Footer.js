// app/components/Footer.js
const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      width: '100%',
      height: '40px',
      backgroundColor: '#f8f8f8', // 배경색
      color: '#666',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '12px',
      borderTop: '1px solid #eee',
      zIndex: 999, // Navbar보다 낮게 설정
    }}>
      © {currentYear} WASEE. All Rights Reserved. | 
      <a href="/admin/login" style={{ marginLeft: '10px', color: '#007aff', textDecoration: 'none' }}>
        Admin Login
      </a>
    </footer>
  );
};

export default Footer;