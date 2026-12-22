---
title: Kỷ lục thế giới khối rubik: lần giải 3x3 nhanh nhất
description: Kỷ lục thế giới 3x3 là {single333.time} giây của {single333.name} ({single333.date}). Xem bản xáo trộn chính thức và xem lại từng nước đi trên khối 3D.
h1: Kỷ lục thế giới về khối rubik
published: 2026-12-22
checked: 2026-12-21
---

[[record single333]]

## Kỷ lục là gì?

Đó là lần giải đơn nhanh nhất một khối rubik 3x3 từ trước đến nay tại một cuộc thi chính thức của **World Cube Association (WCA)**. Chỉ những lần giải tại các cuộc thi chính thức của WCA mới được tính, với trọng tài, bản xáo trộn chính thức và đồng hồ đặc biệt [S2]. Một lần giải nhanh ở nhà, hay trong một video, không phải là kỷ lục thế giới.

WCA giữ hai kỷ lục thế giới cho khối 3x3: lần giải **đơn** nhanh nhất, và **trung bình** nhanh nhất của năm lần giải [S2, rule 9i1]. Bài này nói về kỷ lục đơn.

## Chuyện đã xảy ra thế nào?

Cuộc thi Guangzhou Grand Open 2026 diễn ra vào ngày 5 và 6 tháng 10 năm 2026 [R2]. Xuanyi Geng thi ở vòng hai của khối 3x3. Ngay lần giải đầu tiên của vòng đó, anh mất **2,51 giây** [R1].

Năm lần giải của anh trong vòng đó là [R1]:

| Lần giải | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Thời gian | **2,51** | 3,99 | 3,21 | 4,42 | 4,75 |

## Nó phá kỷ lục nào?

Kỷ lục trước đó là **2,76 giây**, của Teodor Zajder (Ba Lan). Anh lập kỷ lục này vào ngày 8 tháng 2 năm 2026 tại GLS Big Cubes Gdańsk 2026 ở Ba Lan. Đó là lần giải 3x3 chính thức đầu tiên dưới 3 giây [R3, R4]. Lần giải của Geng nhanh hơn 0,25 giây.

## Lần giải trông như thế nào, từng nước đi một

WCA công bố các bản xáo trộn chính thức của các cuộc thi [R5]. Những người chơi khác đã xem video của lần giải và ghi lại từng nước đi. Việc này gọi là **dựng lại** (reconstruction).

**Bản xáo trộn chính thức** (vòng 2, nhóm A, bản xáo trộn số 1 của khối 3x3 tại Guangzhou Grand Open 2026) [R5]:

```
B2 U2 F2 D L2 D B D2 R2 B2 U D B2 U F D' F2 R
```

**Lời giải**, do người chơi "Stewy" dựng lại trên reco.nz [R6]:

```
x' z'                                // xoay cả khối
U' r' R2 U' R2' D' R2 U R' U' D'     // chữ thập và hai cặp cùng lúc
R' U' R                              // cặp thứ ba
L' U' L                              // cặp thứ tư
R' U R U R' U2' R U R D R' U2 R D' R' // lớp cuối, bằng một thuật toán
```

Đó là **32 lần xoay trong 2,51 giây**: gần 13 lần xoay mỗi giây [R6].

*Chúng tôi đã kiểm tra thế nào:* Bản dựng lại trên reco.nz viết bản xáo trộn bằng ít nước đi hơn bản chính thức. Chúng tôi thử cả hai trên một mô hình khối rubik trong máy tính: chúng xáo khối về đúng cùng một vị trí. Rồi chúng tôi kiểm tra rằng lời giải ở trên thật sự giải xong khối sau bản xáo trộn chính thức. Đúng vậy, trong 32 lần xoay. (Một bản dựng lại khác, trên cuberoot.me, có các nước đi giống hệt [R7].)

[[replay single333]]

Nút này mở bản xáo trộn chính thức và lời giải trong [phân tích lần giải](/solve-analysis/) của chúng tôi, để bạn xem lại chậm rãi, từng nước đi một.

### Anh ấy đã làm gì?

1. **Quan sát.** Anh nhìn khối trong vài giây và lên kế hoạch cho những nước đi đầu tiên. Rồi anh xoay cả khối để cầm nó theo cách mình muốn.
2. **Chữ thập và hai cặp cùng lúc.** Thông thường bạn giải chữ thập trước, rồi từng cặp một. Anh giải chữ thập và hai cặp cùng nhau chỉ trong 11 lần xoay.
3. **Cặp thứ ba và thứ tư.** Mỗi cặp chỉ ba lần xoay. Khi giải cặp cuối, anh cũng xoay tất cả các cạnh của lớp cuối về đúng hướng.
4. **Lớp cuối trong một bước.** Anh dùng một thuật toán giải cả lớp cuối cùng một lúc. Nó thuộc về một bộ lớn gọi là ZBLL. → [Thuật toán ZBLL](/algs/zbll/)

Bản xáo trộn may mắn có giúp ích, nhưng chỉ khi bạn nhìn ra nó trong 15 giây quan sát và xoay được nhanh như vậy. Hầu hết người chơi giải lớp cuối bằng hai bước. Hãy bắt đầu với [khóa học CFOP](/3x3/cfop/) để học cách làm.

## Video

[[video single333]]

Video lần giải đúng như lúc diễn ra và cùng lần giải đó được làm chậm (100 khung hình mỗi giây), kênh YouTube **CubeRoot** [R8] [R9].
*(Video đầu tiên hiện ảnh xem trước từ YouTube (Google). Bản thân các video chỉ tải sau khi bạn chạm vào.)*

## Tự thử nhé

- Bấm giờ các lần giải của riêng bạn với [đồng hồ bấm giờ cho khối rubik](/timer/).
- Dán lần giải của bạn vào [phân tích lần giải](/solve-analysis/) và xem các bước của bạn.
- Tìm hiểu thêm về các cuộc thi: [Speedcubing: sở thích và môn thể thao](/speedcubing/).

---

*Vì sao không có ảnh? Chúng tôi không tự đăng ảnh của người thật. Nhiều người trong những câu chuyện này là trẻ em. Khi có video của một lần giải, chúng tôi hiện ảnh xem trước từ YouTube và dẫn liên kết đến video đó.*

*Rubik's Cube là tên thương hiệu của chủ sở hữu. TwistMentor là trang học miễn phí và không có liên hệ với thương hiệu này hay với World Cube Association.*
