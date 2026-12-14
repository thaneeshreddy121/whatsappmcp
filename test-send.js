async function test() {
  const res = await fetch('http://localhost:3000/api/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: '917337240041',
      text: 'Hello from my own WhatsApp MCP Server'
    })
  });
  const data = await res.json();
  console.log(data);
}
test();