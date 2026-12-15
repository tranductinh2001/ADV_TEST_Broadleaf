/**
 * Sơ đồ UML Class Diagram & Sequence/Flow SVG trực quan cho từng trong 6 bài Test
 * đối chiếu kiến trúc Web A (Không Design Pattern) vs Web B (Có Design Pattern kiểu Broadleaf).
 */

export const PATTERN_DIAGRAMS = {
  strategy: {
    whyNoCoreEdit:
      '<strong>Tại sao Web B chạy được gói mới mà KHÔNG cần sửa code lõi?</strong> ' +
      'Trong Broadleaf, file lõi (<code>ShippingStrategyActivity</code>) được đóng gói sẵn như một <b>"ổ cắm 2 chấu"</b> chỉ biết đến hợp đồng chung <code>ShippingStrategy</code> (hàm <code>applyShipping(order)</code>). ' +
      'Để thêm gói <code>Flat $1.50</code>, lập trình viên tạo <b>1 file rời hoàn toàn mới</b> (<code>plugins/Flat150ConfigStrategy.js</code>) rồi khai báo tên trong file cấu hình <code>config/broadleaf-beans.json</code>. ' +
      'Spring/IoC container tự nạp và "cắm" object mới vào ổ cắm đó — <b>file lõi không bị mở ra sửa bất kỳ chữ nào!</b> Ngược lại ở Web A, hàm thanh toán dính cứng chuỗi <code>if/else</code> nên buộc phải mở file lõi ra sửa.',
    leftSvg: `
      <svg viewBox="0 0 540 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arrRed" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 Z" fill="#c62828"/>
          </marker>
          <marker id="arrGray" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 Z" fill="#525f59"/>
          </marker>
        </defs>
        <rect x="12" y="12" width="516" height="220" rx="8" fill="#fff9f6" stroke="#f2b7bd" stroke-width="1.5"/>
        <text x="24" y="34" font-size="12" font-weight="700" fill="#b8560d">Web A — 1 tệp đơn khối (NaiveMonolithBackend.js)</text>
        <rect x="28" y="52" width="215" height="156" rx="6" fill="#fff" stroke="#e8761e" stroke-width="1.5"/>
        <text x="135" y="72" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e2724">processCheckout()</text>
        <line x1="28" y1="80" x2="243" y2="80" stroke="#f4c6a4"/>
        <text x="38" y="99" font-size="10.5" fill="#1e2724">if (ship === "standard") ...</text>
        <text x="38" y="118" font-size="10.5" fill="#1e2724">else if (ship === "vip_banded") ...</text>
        <text x="38" y="137" font-size="10.5" fill="#1e2724">else if (ship === "null") ...</text>
        <rect x="36" y="148" width="198" height="46" rx="4" fill="#fdebed" stroke="#ef9a9a"/>
        <text x="44" y="166" font-size="10.5" font-weight="700" fill="#c62828">else → Throw Error!</text>
        <text x="44" y="183" font-size="10" fill="#8c1d27">Không hỗ trợ flat_15k</text>

        <rect x="295" y="65" width="215" height="58" rx="6" fill="#fff3e0" stroke="#e8761e" stroke-dasharray="4 3"/>
        <text x="402" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#b8560d">Yêu cầu mới: Flat $1.50</text>
        <text x="402" y="106" text-anchor="middle" font-size="10" fill="#5b4024">File cấu hình hoặc plugin mới</text>

        <line x1="295" y1="95" x2="246" y2="162" stroke="#c62828" stroke-width="2" marker-end="url(#arrRed)"/>
        <rect x="275" y="150" width="235" height="58" rx="6" fill="#fdebed" stroke="#c62828"/>
        <text x="392" y="172" text-anchor="middle" font-size="11" font-weight="700" fill="#c62828">❌ BẮT BUỘC MỞ FILE LÕI SỬA CODE</text>
        <text x="392" y="191" text-anchor="middle" font-size="10" fill="#8c1d27">Nguy cơ gõ nhầm làm hỏng 3 nhánh cũ</text>
      </svg>`,
    rightSvg: `
      <svg viewBox="0 0 560 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arrGreen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 Z" fill="#03792b"/>
          </marker>
          <marker id="triOpen" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
            <path d="M1,1 L9,5 L1,9 Z" fill="#fff" stroke="#03792b" stroke-width="1.4"/>
          </marker>
        </defs>
        <rect x="8" y="10" width="544" height="225" rx="8" fill="#f4fbf6" stroke="#a4d9b5" stroke-width="1.5"/>
        <text x="20" y="31" font-size="12" font-weight="700" fill="#03792b">Web B — UML &amp; Luồng Strategy + IoC (0 dòng code lõi sửa)</text>

        <!-- Core Activity (Locked) -->
        <rect x="20" y="48" width="175" height="72" rx="6" fill="#fff" stroke="#03792b" stroke-width="1.6"/>
        <text x="107" y="65" text-anchor="middle" font-size="10" fill="#03792b">«Lõi khóa cứng · 0 sửa»</text>
        <text x="107" y="81" text-anchor="middle" font-size="11" font-weight="700" fill="#1e2724">ShippingStrategyActivity</text>
        <line x1="20" y1="88" x2="195" y2="88" stroke="#d9e1dd"/>
        <text x="28" y="106" font-size="10" fill="#1e2724">strategy.applyShipping(order)</text>

        <!-- Strategy Interface -->
        <rect x="260" y="45" width="180" height="62" rx="6" fill="#e4f5ea" stroke="#03792b" stroke-width="1.6"/>
        <text x="350" y="62" text-anchor="middle" font-size="10" fill="#014d1c">«Interface · Ổ cắm chung»</text>
        <text x="350" y="78" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e2724">ShippingStrategy</text>
        <text x="350" y="96" text-anchor="middle" font-size="10" fill="#1e2724">+ applyShipping(order)</text>

        <line x1="195" y1="76" x2="258" y2="76" stroke="#03792b" stroke-width="1.6" marker-end="url(#arrGreen)"/>

        <!-- Concrete Strategies -->
        <rect x="205" y="152" width="142" height="58" rx="6" fill="#fff" stroke="#525f59"/>
        <text x="276" y="172" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1e2724">Standard / VIP / Null</text>
        <text x="276" y="190" text-anchor="middle" font-size="9.5" fill="#525f59">Các chiến lược có sẵn</text>

        <rect x="362" y="148" width="176" height="66" rx="6" fill="#d8f3dc" stroke="#03792b" stroke-width="2"/>
        <text x="450" y="166" text-anchor="middle" font-size="9.5" font-weight="700" fill="#03792b">«FILE MỚI · plugins/»</text>
        <text x="450" y="182" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1e2724">Flat150ConfigStrategy</text>
        <text x="450" y="200" text-anchor="middle" font-size="9.5" fill="#014d1c">Gán shippingFee = $1.50</text>

        <!-- Realization arrows -->
        <line x1="276" y1="152" x2="325" y2="109" stroke="#03792b" stroke-dasharray="4 3" marker-end="url(#triOpen)"/>
        <line x1="450" y1="148" x2="380" y2="109" stroke="#03792b" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#triOpen)"/>

        <!-- Config IoC injection -->
        <rect x="20" y="150" width="168" height="62" rx="6" fill="#fdf2d0" stroke="#d4a017"/>
        <text x="104" y="169" text-anchor="middle" font-size="10" font-weight="700" fill="#5b4914">config/broadleaf-beans.json</text>
        <text x="104" y="186" text-anchor="middle" font-size="9.5" fill="#5b4914">"flat_15k" → Flat150ConfigStrategy</text>
        <text x="104" y="201" text-anchor="middle" font-size="9.5" font-weight="700" fill="#03792b">Container tự tiêm (IoC) ↗</text>
        <line x1="104" y1="150" x2="104" y2="122" stroke="#03792b" stroke-width="1.6" marker-end="url(#arrGreen)"/>
      </svg>`,
  },

  proxy: {
    whyNoCoreEdit:
      '<strong>Tại sao cắm thêm mã <code>1STBUY (-20%)</code> mà không sửa hàm thanh toán?</strong> ' +
      'Trong Broadleaf, lõi thanh toán không gọi thẳng tới từng module quà tặng hay giảm giá. Nó chỉ giữ một <b>người đại diện ảo (<code>$Proxy</code>)</b> sinh bằng <code>Proxy.newProxyInstance()</code>. ' +
      'Khi bạn tạo file mới <code>plugins/FlashSaleBonusHandler.js</code> với <code>priority = 50</code> và đăng ký vào danh sách, <code>ExtensionManager</code> tự gọi plugin đó trước (<code>-$8.39</code>), ' +
      'rồi gọi tiếp <code>VipGift (priority 100, -$5.00)</code> và dừng ngay khi gặp <code>HANDLED_STOP</code> (chặn <code>Loyalty priority 200</code>).',
    leftSvg: `
      <svg viewBox="0 0 540 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <rect x="12" y="12" width="516" height="220" rx="8" fill="#fff9f6" stroke="#f2b7bd" stroke-width="1.5"/>
        <text x="24" y="34" font-size="12" font-weight="700" fill="#b8560d">Web A — Không có Proxy trung gian</text>
        <rect x="30" y="55" width="215" height="150" rx="6" fill="#fff" stroke="#e8761e" stroke-width="1.5"/>
        <text x="137" y="75" text-anchor="middle" font-size="11" font-weight="700">processCheckout()</text>
        <text x="42" y="102" font-size="10.5">1. if (enableGift): giảm $5.00</text>
        <text x="42" y="124" font-size="10.5">2. if (enableLoyalty && !stop)</text>
        <rect x="38" y="140" width="198" height="48" rx="4" fill="#fff3e0" stroke="#e8761e"/>
        <text x="46" y="160" font-size="10" font-weight="700" fill="#b8560d">Không có nhánh if cho 1STBUY!</text>
        <text x="46" y="177" font-size="10" fill="#5b4024">→ Giảm thiếu $8.39 cho khách</text>

        <rect x="295" y="78" width="210" height="82" rx="6" fill="#fdebed" stroke="#c62828" stroke-dasharray="4 3"/>
        <text x="400" y="106" text-anchor="middle" font-size="11" font-weight="700" fill="#c62828">Plugin ngoài: FlashSale 1STBUY</text>
        <text x="400" y="126" text-anchor="middle" font-size="10" fill="#8c1d27">BỊ BỎ RƠI BÊN NGOÀI</text>
        <text x="400" y="144" text-anchor="middle" font-size="9.5" fill="#8c1d27">(trừ khi sửa file lõi viết thêm if)</text>
      </svg>`,
    rightSvg: `
      <svg viewBox="0 0 560 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arrP" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 Z" fill="#5b21b6"/>
          </marker>
          <marker id="arrG2" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 Z" fill="#03792b"/>
          </marker>
        </defs>
        <rect x="8" y="10" width="544" height="225" rx="8" fill="#f4fbf6" stroke="#a4d9b5" stroke-width="1.5"/>
        <text x="20" y="31" font-size="12" font-weight="700" fill="#03792b">Web B — UML Dynamic Proxy + Chain of Responsibility</text>

        <rect x="18" y="52" width="128" height="58" rx="6" fill="#fff" stroke="#03792b"/>
        <text x="82" y="75" text-anchor="middle" font-size="10.5" font-weight="700">ExtensionHookActivity</text>
        <text x="82" y="93" text-anchor="middle" font-size="9.5" fill="#525f59">getProxy().apply()</text>

        <rect x="176" y="48" width="136" height="66" rx="6" fill="#f3ecff" stroke="#6d28d9" stroke-width="1.8"/>
        <text x="244" y="68" text-anchor="middle" font-size="10" font-weight="700" fill="#5b21b6">«$Proxy»</text>
        <text x="244" y="84" text-anchor="middle" font-size="10.5" font-weight="700">ExtensionManager</text>
        <text x="244" y="100" text-anchor="middle" font-size="9.5" fill="#5b21b6">invoke() · sort priority</text>

        <line x1="146" y1="81" x2="174" y2="81" stroke="#5b21b6" stroke-width="1.6" marker-end="url(#arrP)"/>

        <!-- Chain handlers -->
        <rect x="348" y="44" width="190" height="48" rx="6" fill="#d8f3dc" stroke="#03792b" stroke-width="1.6"/>
        <text x="443" y="63" text-anchor="middle" font-size="10" font-weight="700" fill="#03792b">p=50 · FlashSale (Plugin ngoài)</text>
        <text x="443" y="80" text-anchor="middle" font-size="9.5">-$8.39 → HANDLED_CONTINUE</text>

        <rect x="348" y="104" width="190" height="48" rx="6" fill="#fff3e0" stroke="#e8761e" stroke-width="1.6"/>
        <text x="443" y="123" text-anchor="middle" font-size="10" font-weight="700" fill="#b8560d">p=100 · VipGiftHandler</text>
        <text x="443" y="140" text-anchor="middle" font-size="9.5">-$5.00 → HANDLED_STOP ✋</text>

        <rect x="348" y="164" width="190" height="46" rx="6" fill="#eef1f0" stroke="#9aa5a0" stroke-dasharray="4 3"/>
        <text x="443" y="183" text-anchor="middle" font-size="10" font-weight="700" fill="#525f59">p=200 · LoyaltyHandler</text>
        <text x="443" y="199" text-anchor="middle" font-size="9.5" fill="#525f59">(Bị dừng trước nên không chạy)</text>

        <line x1="312" y1="70" x2="346" y2="68" stroke="#03792b" stroke-width="1.5" marker-end="url(#arrG2)"/>
        <line x1="443" y1="92" x2="443" y2="102" stroke="#03792b" stroke-width="1.5" marker-end="url(#arrG2)"/>
        <text x="443" y="160" text-anchor="middle" font-size="10" font-weight="800" fill="#c62828">✕ DỪNG CHUỖI</text>
        <text x="155" y="192" font-size="10" fill="#5b21b6">⚡ Đánh đổi: mọi lời gọi qua $Proxy</text>
        <text x="155" y="208" font-size="10" fill="#5b21b6">   tốn thêm chi phí reflection (~ms)</text>
      </svg>`,
  },

  rollback: {
    whyNoCoreEdit:
      '<strong>Tại sao Web B hoàn lại đủ $100 và hủy Thuế khi bước cuối gặp lỗi?</strong> ' +
      'Trong Broadleaf, quy trình thanh toán không phải 1 hàm dài mà là chuỗi các <code>Activity</code> độc lập do <code>SequenceProcessor</code> điều phối theo thứ tự <code>order</code>. ' +
      'Mỗi bước quan trọng (<code>ConfirmPaymentActivity</code>, <code>CommitTaxActivity</code>) khi chạy xong đều tự đẩy một <b>lệnh hoàn tác (<code>RollbackHandler</code>)</b> vào ngăn xếp LIFO của <code>ActivityStateManager</code>. ' +
      'Khi <code>DecrementInventoryActivity</code> ném lỗi, bộ điều phối tự động bật ngược ngăn xếp: hủy Thuế trước → hoàn Tiền sau!',
    leftSvg: `
      <svg viewBox="0 0 540 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <defs><marker id="arR" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="#c62828"/></marker></defs>
        <rect x="12" y="12" width="516" height="220" rx="8" fill="#fff9f6" stroke="#f2b7bd" stroke-width="1.5"/>
        <text x="24" y="34" font-size="12" font-weight="700" fill="#b8560d">Web A — Hàm tuần tự không có ngăn xếp hoàn tác</text>

        <rect x="24" y="65" width="135" height="54" rx="6" fill="#e8f7ee" stroke="#03792b"/>
        <text x="91" y="88" text-anchor="middle" font-size="10.5" font-weight="700">1. Trừ ví -$39.93</text>
        <text x="91" y="106" text-anchor="middle" font-size="9.5" fill="#03792b">CAPTURED (Còn $60.07)</text>

        <rect x="188" y="65" width="135" height="54" rx="6" fill="#e8f7ee" stroke="#03792b"/>
        <text x="255" y="88" text-anchor="middle" font-size="10.5" font-weight="700">2. Chốt hóa đơn Thuế</text>
        <text x="255" y="106" text-anchor="middle" font-size="9.5" fill="#03792b">COMMITTED</text>

        <rect x="354" y="65" width="150" height="54" rx="6" fill="#fdebed" stroke="#c62828" stroke-width="1.8"/>
        <text x="429" y="88" text-anchor="middle" font-size="10.5" font-weight="700" fill="#c62828">3. Trừ kho ❌ LỖI!</text>
        <text x="429" y="106" text-anchor="middle" font-size="9.5" fill="#8c1d27">Hết áo Habanero</text>

        <line x1="159" y1="92" x2="186" y2="92" stroke="#03792b" stroke-width="1.5" marker-end="url(#arR)"/>
        <line x1="323" y1="92" x2="352" y2="92" stroke="#c62828" stroke-width="1.5" marker-end="url(#arR)"/>

        <rect x="65" y="148" width="410" height="62" rx="6" fill="#fdebed" stroke="#c62828"/>
        <text x="270" y="172" text-anchor="middle" font-size="11.5" font-weight="700" fill="#c62828">❌ KHÔNG CÓ ĐƯỜNG QUAY LUI — DỮ LIỆU BỊ TREO</text>
        <text x="270" y="193" text-anchor="middle" font-size="10.5" fill="#8c1d27">Đơn thất bại nhưng ví khách mất $39.93 &amp; hóa đơn thuế vẫn tồn tại!</text>
      </svg>`,
    rightSvg: `
      <svg viewBox="0 0 560 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arG" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="#03792b"/></marker>
          <marker id="arB" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="#00695c"/></marker>
        </defs>
        <rect x="8" y="10" width="544" height="225" rx="8" fill="#f4fbf6" stroke="#a4d9b5" stroke-width="1.5"/>
        <text x="20" y="31" font-size="12" font-weight="700" fill="#03792b">Web B — UML Chain of Responsibility + Command Rollback (LIFO)</text>

        <rect x="20" y="45" width="520" height="28" rx="5" fill="#e4f5ea" stroke="#03792b"/>
        <text x="280" y="63" text-anchor="middle" font-size="10.5" font-weight="700" fill="#014d1c">SequenceProcessor (doActivities) ↔ ActivityStateManager (LIFO Stack)</text>

        <rect x="24" y="88" width="150" height="48" rx="6" fill="#fff" stroke="#03792b"/>
        <text x="99" y="108" text-anchor="middle" font-size="10" font-weight="700">1. PaymentActivity (3000)</text>
        <text x="99" y="124" text-anchor="middle" font-size="9.5" fill="#03792b">Đẩy Rollback #1 vào Stack</text>

        <rect x="202" y="88" width="150" height="48" rx="6" fill="#fff" stroke="#03792b"/>
        <text x="277" y="108" text-anchor="middle" font-size="10" font-weight="700">2. TaxActivity (4000)</text>
        <text x="277" y="124" text-anchor="middle" font-size="9.5" fill="#03792b">Đẩy Rollback #2 vào Stack</text>

        <rect x="380" y="88" width="158" height="48" rx="6" fill="#fdebed" stroke="#c62828" stroke-width="1.6"/>
        <text x="459" y="108" text-anchor="middle" font-size="10" font-weight="700" fill="#c62828">3. InventoryActivity (5000)</text>
        <text x="459" y="124" text-anchor="middle" font-size="9.5" fill="#8c1d27">❌ Ném lỗi → Kích hoạt LIFO</text>

        <line x1="174" y1="112" x2="200" y2="112" stroke="#03792b" stroke-width="1.5" marker-end="url(#arG)"/>
        <line x1="352" y1="112" x2="378" y2="112" stroke="#c62828" stroke-width="1.5" marker-end="url(#arG)"/>

        <!-- LIFO reverse arrows -->
        <rect x="202" y="166" width="150" height="48" rx="6" fill="#e0f2f1" stroke="#00695c" stroke-width="1.6"/>
        <text x="277" y="186" text-anchor="middle" font-size="10" font-weight="700" fill="#004d40">↺ CommitTaxRollback</text>
        <text x="277" y="202" text-anchor="middle" font-size="9.5" fill="#004d40">Chạy #2 trước → REVERTED</text>

        <rect x="24" y="166" width="150" height="48" rx="6" fill="#e0f2f1" stroke="#00695c" stroke-width="1.6"/>
        <text x="99" y="186" text-anchor="middle" font-size="10" font-weight="700" fill="#004d40">↺ PaymentRollback</text>
        <text x="99" y="202" text-anchor="middle" font-size="9.5" fill="#004d40">Trả đủ $100 → VOIDED</text>

        <path d="M459,136 L459,190 L355,190" fill="none" stroke="#00695c" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#arB)"/>
        <line x1="202" y1="190" x2="177" y2="190" stroke="#00695c" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#arB)"/>
      </svg>`,
  },

  template: {
    whyNoCoreEdit:
      '<strong>Tại sao Template Method giữ ngữ cảnh không bị rò rỉ, còn Observer lại lộ độ trễ?</strong> ' +
      'Ở Web B, lớp cha <code>AbstractBroadleafEventListener</code> khóa phương thức <code>onApplicationEvent()</code> (<code>final</code> trong Java) để <b>ép buộc</b> mọi lớp con phải chạy trong khung: ' +
      '<i>Lưu ngữ cảnh cũ → Đặt Locale/Currency của đơn hàng → Gọi hàm con <code>handleApplicationEvent()</code> → Khối <code>finally</code> luôn khôi phục ngữ cảnh cũ</i>. ' +
      'Còn độ trễ 350ms ở Web B chứng minh trung thực lỗi cấu hình ở Broadleaf CE: thiếu <code>TaskExecutor</code> nên Multicaster vẫn chạy đồng bộ!',
    leftSvg: `
      <svg viewBox="0 0 540 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <rect x="12" y="12" width="516" height="220" rx="8" fill="#fff9f6" stroke="#f2b7bd" stroke-width="1.5"/>
        <text x="24" y="34" font-size="12" font-weight="700" fill="#b8560d">Web A — Gửi Mail viết tay không có Template finally</text>
        <rect x="35" y="65" width="135" height="55" rx="6" fill="#fff" stroke="#e8761e"/>
        <text x="102" y="88" text-anchor="middle" font-size="10.5" font-weight="700">1. Gán threadContext</text>
        <text x="102" y="106" text-anchor="middle" font-size="10">locale = "vi-VN"</text>

        <rect x="200" y="65" width="145" height="55" rx="6" fill="#fff3e0" stroke="#e8761e"/>
        <text x="272" y="88" text-anchor="middle" font-size="10.5" font-weight="700">2. Gửi Email (350ms)</text>
        <text x="272" y="106" text-anchor="middle" font-size="10">Chặn luôn luồng chính</text>

        <rect x="375" y="65" width="135" height="55" rx="6" fill="#fdebed" stroke="#c62828"/>
        <text x="442" y="88" text-anchor="middle" font-size="10.5" font-weight="700" fill="#c62828">3. Quên khôi phục!</text>
        <text x="442" y="106" text-anchor="middle" font-size="10" fill="#8c1d27">Vẫn là vi-VN / VND</text>

        <rect x="55" y="150" width="430" height="56" rx="6" fill="#fdebed" stroke="#c62828"/>
        <text x="270" y="174" text-anchor="middle" font-size="11" font-weight="700" fill="#c62828">⚠️ Khách hàng Mỹ kế tiếp bị hiển thị nhầm sang vi-VN / VND</text>
        <text x="270" y="192" text-anchor="middle" font-size="10" fill="#8c1d27">Vì không có lớp cha kiểm soát vòng đời ngữ cảnh</text>
      </svg>`,
    rightSvg: `
      <svg viewBox="0 0 560 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="10" width="544" height="225" rx="8" fill="#f4fbf6" stroke="#a4d9b5" stroke-width="1.5"/>
        <text x="20" y="31" font-size="12" font-weight="700" fill="#03792b">Web B — UML Template Method (final) + Observer Multicaster</text>

        <rect x="22" y="48" width="248" height="106" rx="6" fill="#fff" stroke="#03792b" stroke-width="1.6"/>
        <text x="146" y="65" text-anchor="middle" font-size="10" fill="#03792b">«AbstractClass»</text>
        <text x="146" y="81" text-anchor="middle" font-size="10.5" font-weight="700">AbstractBroadleafEventListener</text>
        <line x1="22" y1="88" x2="270" y2="88" stroke="#d9e1dd"/>
        <text x="30" y="105" font-size="10" font-weight="700" fill="#014d1c">+ final onApplicationEvent():</text>
        <text x="36" y="121" font-size="9.5">try { setLocale; handleApplicationEvent() }</text>
        <text x="36" y="137" font-size="9.5" font-weight="700" fill="#03792b">finally { restore "en-US / USD" ✓ }</text>

        <rect x="22" y="172" width="248" height="44" rx="6" fill="#e4f5ea" stroke="#03792b"/>
        <text x="146" y="191" text-anchor="middle" font-size="10" font-weight="700">NotificationOrderSubmittedListener</text>
        <text x="146" y="206" text-anchor="middle" font-size="9.5">Chỉ điền handleApplicationEvent()</text>
        <line x1="146" y1="172" x2="146" y2="156" stroke="#03792b" stroke-width="1.5"/>

        <rect x="300" y="54" width="236" height="156" rx="6" fill="#fff3e0" stroke="#e8761e"/>
        <text x="418" y="74" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b8560d">BroadleafApplicationEventMulticaster</text>
        <line x1="300" y1="82" x2="536" y2="82" stroke="#f4c6a4"/>
        <text x="312" y="102" font-size="10">isAsynchronous() == true, nhưng:</text>
        <text x="312" y="122" font-size="10" font-weight="700" fill="#c62828">• TaskExecutor == null (Mặc định CE)</text>
        <text x="318" y="138" font-size="9.5" fill="#5b4024">→ Chạy đồng bộ → mất 350ms!</text>
        <text x="312" y="164" font-size="10" font-weight="700" fill="#03792b">• Khi bật TaskExecutor (Async)</text>
        <text x="318" y="180" font-size="9.5" fill="#014d1c">→ Tách luồng riêng → phản hồi &lt;5ms!</text>
      </svg>`,
  },

  visitor: {
    whyNoCoreEdit:
      '<strong>Tại sao Visitor giúp tầng Admin xử lý đúng mọi loại Metadata?</strong> ' +
      'Trong Broadleaf Admin, có nhiều lớp DTO khác nhau (<code>BasicField</code>, <code>BasicCollection</code>, <code>AdornedTargetCollection</code>, <code>MapMetadata</code>). ' +
      'Thay vì dùng chuỗi <code>if (md instanceof ...)</code> (dễ quên cập nhật khi thêm loại mới như Web A), mỗi lớp metadata chỉ cài một hàm <code>accept(visitor)</code> để tự gọi đúng hàm <code>visit...</code> tương ứng trên Visitor (cơ chế <b>Double Dispatch</b>).',
    leftSvg: `
      <svg viewBox="0 0 540 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <rect x="12" y="12" width="516" height="220" rx="8" fill="#fff9f6" stroke="#f2b7bd" stroke-width="1.5"/>
        <text x="24" y="34" font-size="12" font-weight="700" fill="#b8560d">Web A — Chuỗi if/else instanceof dễ bỏ sót</text>
        <rect x="40" y="58" width="460" height="150" rx="6" fill="#fff" stroke="#e8761e"/>
        <text x="58" y="82" font-size="11" font-weight="700">adminMetadataQuery(metadataKind):</text>
        <text x="68" y="106" font-size="10.5">if (kind === "basic") → STANDARD</text>
        <text x="68" y="128" font-size="10.5">else if (kind === "collection") → STANDARD</text>
        <rect x="64" y="142" width="415" height="50" rx="4" fill="#fdebed" stroke="#c62828"/>
        <text x="76" y="163" font-size="10.5" font-weight="700" fill="#c62828">else → Trả sai: STANDARD (UNKNOWN)!</text>
        <text x="76" y="181" font-size="10" fill="#8c1d27">Quên nhánh AdornedTargetCollectionMetadata → mất liên kết sản phẩm</text>
      </svg>`,
    rightSvg: `
      <svg viewBox="0 0 560 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <defs><marker id="arV" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="#03792b"/></marker></defs>
        <rect x="8" y="10" width="544" height="225" rx="8" fill="#f4fbf6" stroke="#a4d9b5" stroke-width="1.5"/>
        <text x="20" y="31" font-size="12" font-weight="700" fill="#03792b">Web B — UML Visitor (Double Dispatch · 0 instanceof)</text>

        <rect x="24" y="55" width="160" height="56" rx="6" fill="#fff" stroke="#03792b"/>
        <text x="104" y="76" text-anchor="middle" font-size="10.5" font-weight="700">FieldMetadata</text>
        <text x="104" y="96" text-anchor="middle" font-size="10">+ accept(MetadataVisitor)</text>

        <rect x="260" y="50" width="272" height="72" rx="6" fill="#e4f5ea" stroke="#03792b" stroke-width="1.6"/>
        <text x="396" y="69" text-anchor="middle" font-size="10" fill="#014d1c">«Interface» MetadataVisitor</text>
        <text x="272" y="88" font-size="10">• visitBasicField() / visitBasicCollection()</text>
        <text x="272" y="106" font-size="10" font-weight="700" fill="#03792b">• visitAdornedTargetCollection() → ADORNED</text>

        <line x1="184" y1="83" x2="258" y2="83" stroke="#03792b" stroke-width="1.6" marker-end="url(#arV)"/>

        <rect x="24" y="148" width="250" height="62" rx="6" fill="#d8f3dc" stroke="#03792b" stroke-width="1.8"/>
        <text x="149" y="170" text-anchor="middle" font-size="10.5" font-weight="700">AdornedTargetCollectionMetadata</text>
        <text x="149" y="190" text-anchor="middle" font-size="10">accept(v) { return v.visitAdornedTargetCollection(this); }</text>

        <line x1="104" y1="148" x2="104" y2="113" stroke="#03792b"/>
        <path d="M274,179 L396,179 L396,125" fill="none" stroke="#03792b" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arV)"/>
      </svg>`,
  },

  builder_proto: {
    whyNoCoreEdit:
      '<strong>Tại sao Builder + Prototype lại giải quyết dứt điểm 2 lỗi khó chịu của Admin?</strong> ' +
      '1) <b>Builder:</b> Hàm tạo rule có nhiều tham số kiểu <code>String</code> đứng cạnh nhau; dùng <code>.label(...).name(...).operators(...)</code> không bao giờ đảo nhầm thứ tự. ' +
      '2) <b>Prototype (<code>clone()</code>):</b> Thay vì hai truy vấn dùng chung một đối tượng lọc trên bộ nhớ, <code>RestrictionFactoryImpl</code> gọi <code>proto.clone()</code> sinh bản sao riêng cho từng truy vấn.',
    leftSvg: `
      <svg viewBox="0 0 540 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <rect x="12" y="12" width="516" height="220" rx="8" fill="#fff9f6" stroke="#f2b7bd" stroke-width="1.5"/>
        <text x="24" y="34" font-size="12" font-weight="700" fill="#b8560d">Web A — Truyền tham số vị trí &amp; Dùng chung 1 Filter</text>
        <rect x="26" y="54" width="488" height="58" rx="6" fill="#fdebed" stroke="#c62828"/>
        <text x="38" y="75" font-size="10.5" font-weight="700" fill="#c62828">❌ Đảo tham số không báo lỗi:</text>
        <text x="38" y="95" font-size="10">createField("vipTier", "rule_...", "STRING", "blcOperators_Text") → label bị gán sai!</text>

        <rect x="26" y="130" width="200" height="76" rx="6" fill="#fff" stroke="#e8761e"/>
        <text x="126" y="152" text-anchor="middle" font-size="10.5" font-weight="700">Truy vấn A (Giá &gt; $15)</text>
        <text x="126" y="172" text-anchor="middle" font-size="10" fill="#c62828">Đọc cùng SHARED_FILTER</text>
        <text x="126" y="192" text-anchor="middle" font-size="10" font-weight="700" fill="#c62828">→ Chỉ ra 1 SP (Bị B đè!)</text>

        <rect x="314" y="130" width="200" height="76" rx="6" fill="#fff" stroke="#e8761e"/>
        <text x="414" y="152" text-anchor="middle" font-size="10.5" font-weight="700">Truy vấn B ("Habanero")</text>
        <text x="414" y="172" text-anchor="middle" font-size="10">Ghi đè lên SHARED_FILTER</text>
        <text x="414" y="192" text-anchor="middle" font-size="10">Ra 1 SP</text>
      </svg>`,
    rightSvg: `
      <svg viewBox="0 0 560 245" class="uml-svg" xmlns="http://www.w3.org/2000/svg">
        <defs><marker id="arBP" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="#03792b"/></marker></defs>
        <rect x="8" y="10" width="544" height="225" rx="8" fill="#f4fbf6" stroke="#a4d9b5" stroke-width="1.5"/>
        <text x="20" y="31" font-size="12" font-weight="700" fill="#03792b">Web B — UML FieldData.Builder + Restriction.clone() (Prototype)</text>

        <rect x="22" y="48" width="232" height="162" rx="6" fill="#fff" stroke="#03792b" stroke-width="1.5"/>
        <text x="138" y="68" text-anchor="middle" font-size="10.5" font-weight="700" fill="#03792b">FieldData.Builder (Bloch)</text>
        <line x1="22" y1="76" x2="254" y2="76" stroke="#d9e1dd"/>
        <text x="32" y="96" font-size="10">.label("rule_customerVipTier")</text>
        <text x="32" y="114" font-size="10">.name("vipTier")</text>
        <text x="32" y="132" font-size="10">.operators("blcOperators_Text")</text>
        <text x="32" y="150" font-size="10" font-weight="700">.build() → FieldData</text>
        <text x="32" y="176" font-size="9.5" fill="#b8560d">⚠ Hạn chế CE thật: build() không</text>
        <text x="32" y="192" font-size="9.5" fill="#b8560d">check thiếu trường bắt buộc!</text>

        <rect x="284" y="48" width="252" height="62" rx="6" fill="#e4f5ea" stroke="#03792b" stroke-width="1.5"/>
        <text x="410" y="68" text-anchor="middle" font-size="10.5" font-weight="700">RestrictionFactoryImpl</text>
        <text x="410" y="86" text-anchor="middle" font-size="10">getRestriction() → proto.clone()</text>

        <rect x="284" y="144" width="118" height="66" rx="6" fill="#d8f3dc" stroke="#03792b"/>
        <text x="343" y="165" text-anchor="middle" font-size="10" font-weight="700">Bản sao A</text>
        <text x="343" y="182" text-anchor="middle" font-size="9.5">Price &gt; $15</text>
        <text x="343" y="198" text-anchor="middle" font-size="9.5" font-weight="700" fill="#03792b">Đủ 2 SP ✓</text>

        <rect x="418" y="144" width="118" height="66" rx="6" fill="#d8f3dc" stroke="#03792b"/>
        <text x="477" y="165" text-anchor="middle" font-size="10" font-weight="700">Bản sao B</text>
        <text x="477" y="182" text-anchor="middle" font-size="9.5">"Habanero"</text>
        <text x="477" y="198" text-anchor="middle" font-size="9.5" font-weight="700" fill="#03792b">Đủ 1 SP ✓</text>

        <line x1="370" y1="110" x2="343" y2="142" stroke="#03792b" stroke-width="1.5" marker-end="url(#arBP)"/>
        <line x1="450" y1="110" x2="477" y2="142" stroke="#03792b" stroke-width="1.5" marker-end="url(#arBP)"/>
      </svg>`,
  },
};
