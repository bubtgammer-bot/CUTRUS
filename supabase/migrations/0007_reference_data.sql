-- CUTRUS 0007: reference data. Bangladesh: 8 divisions, 64 districts, upazilas plus major metropolitan thanas.
-- Compiled from model knowledge plus 2026 news reports of newly approved upazilas. VERIFY against the current official gazette; edit in Admin > Shipping.
insert into shipping_zones(name,is_default) values ('Inside Dhaka City',false),('Dhaka Suburbs',false),('Rest of Bangladesh',true);
insert into divisions(name) values ('Barishal'),('Chattogram'),('Dhaka'),('Khulna'),('Mymensingh'),('Rajshahi'),('Rangpur'),('Sylhet');
insert into districts(division_id,name) select id,'Barguna' from divisions where name='Barishal';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Amtali','upazila'),('Bamna','upazila'),('Barguna Sadar','upazila'),('Betagi','upazila'),('Patharghata','upazila'),('Taltali','upazila')) x(n,k) where d.name='Barguna';
insert into districts(division_id,name) select id,'Barishal' from divisions where name='Barishal';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Agailjhara','upazila'),('Babuganj','upazila'),('Bakerganj','upazila'),('Banaripara','upazila'),('Barishal Sadar','upazila'),('Gaurnadi','upazila'),('Hizla','upazila'),('Mehendiganj','upazila'),('Muladi','upazila'),('Wazirpur','upazila')) x(n,k) where d.name='Barishal';
insert into districts(division_id,name) select id,'Bhola' from divisions where name='Barishal';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bhola Sadar','upazila'),('Borhanuddin','upazila'),('Char Fasson','upazila'),('Daulatkhan','upazila'),('Lalmohan','upazila'),('Manpura','upazila'),('Tazumuddin','upazila')) x(n,k) where d.name='Bhola';
insert into districts(division_id,name) select id,'Jhalokati' from divisions where name='Barishal';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Jhalokati Sadar','upazila'),('Kathalia','upazila'),('Nalchity','upazila'),('Rajapur','upazila')) x(n,k) where d.name='Jhalokati';
insert into districts(division_id,name) select id,'Patuakhali' from divisions where name='Barishal';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bauphal','upazila'),('Dashmina','upazila'),('Dumki','upazila'),('Galachipa','upazila'),('Kalapara','upazila'),('Mirzaganj','upazila'),('Patuakhali Sadar','upazila'),('Rangabali','upazila')) x(n,k) where d.name='Patuakhali';
insert into districts(division_id,name) select id,'Pirojpur' from divisions where name='Barishal';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bhandaria','upazila'),('Indurkani','upazila'),('Kawkhali','upazila'),('Mathbaria','upazila'),('Nazirpur','upazila'),('Nesarabad','upazila'),('Pirojpur Sadar','upazila')) x(n,k) where d.name='Pirojpur';
insert into districts(division_id,name) select id,'Bandarban' from divisions where name='Chattogram';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Alikadam','upazila'),('Bandarban Sadar','upazila'),('Lama','upazila'),('Naikhongchhari','upazila'),('Rowangchhari','upazila'),('Ruma','upazila'),('Thanchi','upazila')) x(n,k) where d.name='Bandarban';
insert into districts(division_id,name) select id,'Brahmanbaria' from divisions where name='Chattogram';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Akhaura','upazila'),('Ashuganj','upazila'),('Bancharampur','upazila'),('Bijoynagar','upazila'),('Brahmanbaria Sadar','upazila'),('Kasba','upazila'),('Nabinagar','upazila'),('Nasirnagar','upazila'),('Sarail','upazila')) x(n,k) where d.name='Brahmanbaria';
insert into districts(division_id,name) select id,'Chandpur' from divisions where name='Chattogram';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Chandpur Sadar','upazila'),('Faridganj','upazila'),('Haimchar','upazila'),('Haziganj','upazila'),('Kachua','upazila'),('Matlab Dakshin','upazila'),('Matlab Uttar','upazila'),('Shahrasti','upazila')) x(n,k) where d.name='Chandpur';
insert into districts(division_id,name) select id,'Chattogram' from divisions where name='Chattogram';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Anwara','upazila'),('Banshkhali','upazila'),('Boalkhali','upazila'),('Chandanaish','upazila'),('Fatikchhari','upazila'),('Hathazari','upazila'),('Karnaphuli','upazila'),('Lohagara','upazila'),('Mirsharai','upazila'),('Patiya','upazila'),('Rangunia','upazila'),('Raozan','upazila'),('Sandwip','upazila'),('Satkania','upazila'),('Sitakunda','upazila'),('Akbar Shah','thana'),('Bakalia','thana'),('Bandar','thana'),('Bayazid Bostami','thana'),('Chandgaon','thana'),('Chawkbazar','thana'),('Double Mooring','thana'),('EPZ','thana'),('Halishahar','thana'),('Khulshi','thana'),('Kotwali','thana'),('Pahartali','thana'),('Panchlaish','thana'),('Patenga','thana'),('Sadarghat','thana')) x(n,k) where d.name='Chattogram';
insert into districts(division_id,name) select id,'Cox''s Bazar' from divisions where name='Chattogram';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Chakaria','upazila'),('Cox''s Bazar Sadar','upazila'),('Eidgaon','upazila'),('Kutubdia','upazila'),('Maheshkhali','upazila'),('Matamuhuri','upazila'),('Pekua','upazila'),('Ramu','upazila'),('Teknaf','upazila'),('Ukhia','upazila')) x(n,k) where d.name='Cox''s Bazar';
insert into districts(division_id,name) select id,'Cumilla' from divisions where name='Chattogram';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bangra','upazila'),('Barura','upazila'),('Brahmanpara','upazila'),('Burichang','upazila'),('Chandina','upazila'),('Chauddagram','upazila'),('Cumilla Adarsha Sadar','upazila'),('Cumilla Sadar Dakshin','upazila'),('Daudkandi','upazila'),('Debidwar','upazila'),('Homna','upazila'),('Laksam','upazila'),('Lalmai','upazila'),('Meghna','upazila'),('Monohargonj','upazila'),('Muradnagar','upazila'),('Nangalkot','upazila'),('Titas','upazila')) x(n,k) where d.name='Cumilla';
insert into districts(division_id,name) select id,'Feni' from divisions where name='Chattogram';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Chhagalnaiya','upazila'),('Daganbhuiyan','upazila'),('Feni Sadar','upazila'),('Fulgazi','upazila'),('Parshuram','upazila'),('Sonagazi','upazila')) x(n,k) where d.name='Feni';
insert into districts(division_id,name) select id,'Khagrachhari' from divisions where name='Chattogram';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Dighinala','upazila'),('Guimara','upazila'),('Khagrachhari Sadar','upazila'),('Lakshmichhari','upazila'),('Mahalchhari','upazila'),('Manikchhari','upazila'),('Matiranga','upazila'),('Panchhari','upazila'),('Ramgarh','upazila')) x(n,k) where d.name='Khagrachhari';
insert into districts(division_id,name) select id,'Lakshmipur' from divisions where name='Chattogram';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Chandraganj','upazila'),('Kamalnagar','upazila'),('Lakshmipur Sadar','upazila'),('Raipur','upazila'),('Ramganj','upazila'),('Ramgati','upazila')) x(n,k) where d.name='Lakshmipur';
insert into districts(division_id,name) select id,'Noakhali' from divisions where name='Chattogram';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Begumganj','upazila'),('Chatkhil','upazila'),('Companiganj','upazila'),('Hatiya','upazila'),('Kabirhat','upazila'),('Noakhali Sadar','upazila'),('Senbagh','upazila'),('Sonaimuri','upazila'),('Subarnachar','upazila')) x(n,k) where d.name='Noakhali';
insert into districts(division_id,name) select id,'Rangamati' from divisions where name='Chattogram';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Baghaichhari','upazila'),('Barkal','upazila'),('Belaichhari','upazila'),('Juraichhari','upazila'),('Kaptai','upazila'),('Kawkhali','upazila'),('Langadu','upazila'),('Naniarchar','upazila'),('Rajasthali','upazila'),('Rangamati Sadar','upazila')) x(n,k) where d.name='Rangamati';
insert into districts(division_id,name) select id,'Dhaka' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Dhamrai','upazila'),('Dohar','upazila'),('Keraniganj','upazila'),('Nawabganj','upazila'),('Savar','upazila'),('Adabor','thana'),('Badda','thana'),('Banani','thana'),('Bangshal','thana'),('Bhashantek','thana'),('Cantonment','thana'),('Chawkbazar','thana'),('Dakshinkhan','thana'),('Darus Salam','thana'),('Demra','thana'),('Dhanmondi','thana'),('Gendaria','thana'),('Gulshan','thana'),('Hatirjheel','thana'),('Hazaribagh','thana'),('Jatrabari','thana'),('Kadamtali','thana'),('Kafrul','thana'),('Kalabagan','thana'),('Kamrangirchar','thana'),('Khilgaon','thana'),('Khilkhet','thana'),('Kotwali','thana'),('Lalbagh','thana'),('Mirpur','thana'),('Mohammadpur','thana'),('Motijheel','thana'),('Mugda','thana'),('New Market','thana'),('Pallabi','thana'),('Paltan','thana'),('Ramna','thana'),('Rampura','thana'),('Rupnagar','thana'),('Sabujbagh','thana'),('Shah Ali','thana'),('Shahbagh','thana'),('Shahjahanpur','thana'),('Sher-e-Bangla Nagar','thana'),('Shyampur','thana'),('Sutrapur','thana'),('Tejgaon','thana'),('Tejgaon Industrial Area','thana'),('Turag','thana'),('Uttara East','thana'),('Uttara West','thana'),('Uttarkhan','thana'),('Vatara','thana'),('Wari','thana')) x(n,k) where d.name='Dhaka';
insert into districts(division_id,name) select id,'Faridpur' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Alfadanga','upazila'),('Bhanga','upazila'),('Boalmari','upazila'),('Charbhadrasan','upazila'),('Faridpur Sadar','upazila'),('Madhukhali','upazila'),('Nagarkanda','upazila'),('Sadarpur','upazila'),('Saltha','upazila')) x(n,k) where d.name='Faridpur';
insert into districts(division_id,name) select id,'Gazipur' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Gazipur Sadar','upazila'),('Kaliakair','upazila'),('Kaliganj','upazila'),('Kapasia','upazila'),('Sreepur','upazila'),('Tongi','thana')) x(n,k) where d.name='Gazipur';
insert into districts(division_id,name) select id,'Gopalganj' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Gopalganj Sadar','upazila'),('Kashiani','upazila'),('Kotalipara','upazila'),('Muksudpur','upazila'),('Tungipara','upazila')) x(n,k) where d.name='Gopalganj';
insert into districts(division_id,name) select id,'Kishoreganj' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Austagram','upazila'),('Bajitpur','upazila'),('Bhairab','upazila'),('Hossainpur','upazila'),('Itna','upazila'),('Karimganj','upazila'),('Katiadi','upazila'),('Kishoreganj Sadar','upazila'),('Kuliarchar','upazila'),('Mithamain','upazila'),('Nikli','upazila'),('Pakundia','upazila'),('Tarail','upazila')) x(n,k) where d.name='Kishoreganj';
insert into districts(division_id,name) select id,'Madaripur' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Dasar','upazila'),('Kalkini','upazila'),('Madaripur Sadar','upazila'),('Rajoir','upazila'),('Shibchar','upazila')) x(n,k) where d.name='Madaripur';
insert into districts(division_id,name) select id,'Manikganj' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Daulatpur','upazila'),('Ghior','upazila'),('Harirampur','upazila'),('Manikganj Sadar','upazila'),('Saturia','upazila'),('Shivalaya','upazila'),('Singair','upazila')) x(n,k) where d.name='Manikganj';
insert into districts(division_id,name) select id,'Munshiganj' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Gazaria','upazila'),('Lohajang','upazila'),('Munshiganj Sadar','upazila'),('Sirajdikhan','upazila'),('Sreenagar','upazila'),('Tongibari','upazila')) x(n,k) where d.name='Munshiganj';
insert into districts(division_id,name) select id,'Narayanganj' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Araihazar','upazila'),('Bandar','upazila'),('Narayanganj Sadar','upazila'),('Rupganj','upazila'),('Sonargaon','upazila'),('Siddhirganj','thana'),('Fatullah','thana')) x(n,k) where d.name='Narayanganj';
insert into districts(division_id,name) select id,'Narsingdi' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Belabo','upazila'),('Monohardi','upazila'),('Narsingdi Sadar','upazila'),('Palash','upazila'),('Raipura','upazila'),('Shibpur','upazila')) x(n,k) where d.name='Narsingdi';
insert into districts(division_id,name) select id,'Rajbari' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Baliakandi','upazila'),('Goalanda','upazila'),('Kalukhali','upazila'),('Pangsha','upazila'),('Rajbari Sadar','upazila')) x(n,k) where d.name='Rajbari';
insert into districts(division_id,name) select id,'Shariatpur' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bhedarganj','upazila'),('Damudya','upazila'),('Gosairhat','upazila'),('Naria','upazila'),('Shariatpur Sadar','upazila'),('Zajira','upazila')) x(n,k) where d.name='Shariatpur';
insert into districts(division_id,name) select id,'Tangail' from divisions where name='Dhaka';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Basail','upazila'),('Bhuapur','upazila'),('Delduar','upazila'),('Dhanbari','upazila'),('Ghatail','upazila'),('Gopalpur','upazila'),('Kalihati','upazila'),('Madhupur','upazila'),('Mirzapur','upazila'),('Nagarpur','upazila'),('Sakhipur','upazila'),('Tangail Sadar','upazila')) x(n,k) where d.name='Tangail';
insert into districts(division_id,name) select id,'Bagerhat' from divisions where name='Khulna';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bagerhat Sadar','upazila'),('Chitalmari','upazila'),('Fakirhat','upazila'),('Kachua','upazila'),('Mollahat','upazila'),('Mongla','upazila'),('Morrelganj','upazila'),('Rampal','upazila'),('Sarankhola','upazila')) x(n,k) where d.name='Bagerhat';
insert into districts(division_id,name) select id,'Chuadanga' from divisions where name='Khulna';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Alamdanga','upazila'),('Chuadanga Sadar','upazila'),('Damurhuda','upazila'),('Jibannagar','upazila')) x(n,k) where d.name='Chuadanga';
insert into districts(division_id,name) select id,'Jashore' from divisions where name='Khulna';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Abhaynagar','upazila'),('Bagherpara','upazila'),('Chaugachha','upazila'),('Jashore Sadar','upazila'),('Jhikargachha','upazila'),('Keshabpur','upazila'),('Manirampur','upazila'),('Sharsha','upazila')) x(n,k) where d.name='Jashore';
insert into districts(division_id,name) select id,'Jhenaidah' from divisions where name='Khulna';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Harinakunda','upazila'),('Jhenaidah Sadar','upazila'),('Kaliganj','upazila'),('Kotchandpur','upazila'),('Maheshpur','upazila'),('Shailkupa','upazila')) x(n,k) where d.name='Jhenaidah';
insert into districts(division_id,name) select id,'Khulna' from divisions where name='Khulna';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Batiaghata','upazila'),('Dacope','upazila'),('Dighalia','upazila'),('Dumuria','upazila'),('Koyra','upazila'),('Paikgachha','upazila'),('Phultala','upazila'),('Rupsha','upazila'),('Terokhada','upazila'),('Daulatpur','thana'),('Khalishpur','thana'),('Khan Jahan Ali','thana'),('Khulna Sadar','thana'),('Sonadanga','thana')) x(n,k) where d.name='Khulna';
insert into districts(division_id,name) select id,'Kushtia' from divisions where name='Khulna';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bheramara','upazila'),('Daulatpur','upazila'),('Khoksa','upazila'),('Kumarkhali','upazila'),('Kushtia Sadar','upazila'),('Mirpur','upazila')) x(n,k) where d.name='Kushtia';
insert into districts(division_id,name) select id,'Magura' from divisions where name='Khulna';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Magura Sadar','upazila'),('Mohammadpur','upazila'),('Shalikha','upazila'),('Sreepur','upazila')) x(n,k) where d.name='Magura';
insert into districts(division_id,name) select id,'Meherpur' from divisions where name='Khulna';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Gangni','upazila'),('Meherpur Sadar','upazila'),('Mujibnagar','upazila')) x(n,k) where d.name='Meherpur';
insert into districts(division_id,name) select id,'Narail' from divisions where name='Khulna';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Kalia','upazila'),('Lohagara','upazila'),('Narail Sadar','upazila')) x(n,k) where d.name='Narail';
insert into districts(division_id,name) select id,'Satkhira' from divisions where name='Khulna';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Assasuni','upazila'),('Debhata','upazila'),('Kalaroa','upazila'),('Kaliganj','upazila'),('Satkhira Sadar','upazila'),('Shyamnagar','upazila'),('Tala','upazila')) x(n,k) where d.name='Satkhira';
insert into districts(division_id,name) select id,'Jamalpur' from divisions where name='Mymensingh';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bakshiganj','upazila'),('Dewanganj','upazila'),('Islampur','upazila'),('Jamalpur Sadar','upazila'),('Madarganj','upazila'),('Melandaha','upazila'),('Sarishabari','upazila')) x(n,k) where d.name='Jamalpur';
insert into districts(division_id,name) select id,'Mymensingh' from divisions where name='Mymensingh';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bhaluka','upazila'),('Dakshin Gafargaon','upazila'),('Dhobaura','upazila'),('Fulbaria','upazila'),('Gafargaon','upazila'),('Gauripur','upazila'),('Haluaghat','upazila'),('Ishwarganj','upazila'),('Muktagachha','upazila'),('Mymensingh Sadar','upazila'),('Nandail','upazila'),('Phulpur','upazila'),('Tarakanda','upazila'),('Trishal','upazila')) x(n,k) where d.name='Mymensingh';
insert into districts(division_id,name) select id,'Netrokona' from divisions where name='Mymensingh';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Atpara','upazila'),('Barhatta','upazila'),('Durgapur','upazila'),('Kalmakanda','upazila'),('Kendua','upazila'),('Khaliajuri','upazila'),('Madan','upazila'),('Mohanganj','upazila'),('Netrokona Sadar','upazila'),('Purbadhala','upazila')) x(n,k) where d.name='Netrokona';
insert into districts(division_id,name) select id,'Sherpur' from divisions where name='Mymensingh';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Jhenaigati','upazila'),('Nakla','upazila'),('Nalitabari','upazila'),('Sherpur Sadar','upazila'),('Sreebardi','upazila')) x(n,k) where d.name='Sherpur';
insert into districts(division_id,name) select id,'Bogura' from divisions where name='Rajshahi';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Adamdighi','upazila'),('Bogura Sadar','upazila'),('Dhunat','upazila'),('Dhupchanchia','upazila'),('Gabtali','upazila'),('Kahaloo','upazila'),('Mokamtala','upazila'),('Nandigram','upazila'),('Sariakandi','upazila'),('Shajahanpur','upazila'),('Sherpur','upazila'),('Shibganj','upazila'),('Sonatala','upazila')) x(n,k) where d.name='Bogura';
insert into districts(division_id,name) select id,'Chapainawabganj' from divisions where name='Rajshahi';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bholahat','upazila'),('Chapainawabganj Sadar','upazila'),('Gomastapur','upazila'),('Nachole','upazila'),('Shibganj','upazila')) x(n,k) where d.name='Chapainawabganj';
insert into districts(division_id,name) select id,'Joypurhat' from divisions where name='Rajshahi';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Akkelpur','upazila'),('Joypurhat Sadar','upazila'),('Kalai','upazila'),('Khetlal','upazila'),('Panchbibi','upazila')) x(n,k) where d.name='Joypurhat';
insert into districts(division_id,name) select id,'Naogaon' from divisions where name='Rajshahi';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Atrai','upazila'),('Badalgachhi','upazila'),('Dhamoirhat','upazila'),('Manda','upazila'),('Mohadevpur','upazila'),('Naogaon Sadar','upazila'),('Niamatpur','upazila'),('Patnitala','upazila'),('Porsha','upazila'),('Raninagar','upazila'),('Sapahar','upazila')) x(n,k) where d.name='Naogaon';
insert into districts(division_id,name) select id,'Natore' from divisions where name='Rajshahi';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bagatipara','upazila'),('Baraigram','upazila'),('Gurudaspur','upazila'),('Lalpur','upazila'),('Naldanga','upazila'),('Natore Sadar','upazila'),('Singra','upazila')) x(n,k) where d.name='Natore';
insert into districts(division_id,name) select id,'Pabna' from divisions where name='Rajshahi';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Atgharia','upazila'),('Bera','upazila'),('Bhangura','upazila'),('Chatmohar','upazila'),('Faridpur','upazila'),('Ishwardi','upazila'),('Pabna Sadar','upazila'),('Santhia','upazila'),('Sujanagar','upazila')) x(n,k) where d.name='Pabna';
insert into districts(division_id,name) select id,'Rajshahi' from divisions where name='Rajshahi';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bagha','upazila'),('Bagmara','upazila'),('Charghat','upazila'),('Durgapur','upazila'),('Godagari','upazila'),('Mohanpur','upazila'),('Paba','upazila'),('Puthia','upazila'),('Tanore','upazila'),('Boalia','thana'),('Motihar','thana'),('Rajpara','thana'),('Shah Makhdum','thana')) x(n,k) where d.name='Rajshahi';
insert into districts(division_id,name) select id,'Sirajganj' from divisions where name='Rajshahi';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Belkuchi','upazila'),('Chauhali','upazila'),('Kamarkhanda','upazila'),('Kazipur','upazila'),('Raiganj','upazila'),('Shahjadpur','upazila'),('Sirajganj Sadar','upazila'),('Tarash','upazila'),('Ullahpara','upazila')) x(n,k) where d.name='Sirajganj';
insert into districts(division_id,name) select id,'Dinajpur' from divisions where name='Rangpur';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Birampur','upazila'),('Birganj','upazila'),('Biral','upazila'),('Bochaganj','upazila'),('Chirirbandar','upazila'),('Dinajpur Sadar','upazila'),('Fulbari','upazila'),('Ghoraghat','upazila'),('Hakimpur','upazila'),('Kaharole','upazila'),('Khansama','upazila'),('Nawabganj','upazila'),('Parbatipur','upazila')) x(n,k) where d.name='Dinajpur';
insert into districts(division_id,name) select id,'Gaibandha' from divisions where name='Rangpur';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Fulchhari','upazila'),('Gaibandha Sadar','upazila'),('Gobindaganj','upazila'),('Palashbari','upazila'),('Sadullapur','upazila'),('Saghata','upazila'),('Sundarganj','upazila')) x(n,k) where d.name='Gaibandha';
insert into districts(division_id,name) select id,'Kurigram' from divisions where name='Rangpur';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bhurungamari','upazila'),('Char Rajibpur','upazila'),('Chilmari','upazila'),('Kurigram Sadar','upazila'),('Nageshwari','upazila'),('Phulbari','upazila'),('Rajarhat','upazila'),('Raumari','upazila'),('Ulipur','upazila')) x(n,k) where d.name='Kurigram';
insert into districts(division_id,name) select id,'Lalmonirhat' from divisions where name='Rangpur';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Aditmari','upazila'),('Hatibandha','upazila'),('Kaliganj','upazila'),('Lalmonirhat Sadar','upazila'),('Patgram','upazila')) x(n,k) where d.name='Lalmonirhat';
insert into districts(division_id,name) select id,'Nilphamari' from divisions where name='Rangpur';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Dimla','upazila'),('Domar','upazila'),('Jaldhaka','upazila'),('Kishoreganj','upazila'),('Nilphamari Sadar','upazila'),('Saidpur','upazila')) x(n,k) where d.name='Nilphamari';
insert into districts(division_id,name) select id,'Panchagarh' from divisions where name='Rangpur';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Atwari','upazila'),('Boda','upazila'),('Debiganj','upazila'),('Panchagarh Sadar','upazila'),('Tetulia','upazila')) x(n,k) where d.name='Panchagarh';
insert into districts(division_id,name) select id,'Rangpur' from divisions where name='Rangpur';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Badarganj','upazila'),('Gangachara','upazila'),('Kaunia','upazila'),('Mithapukur','upazila'),('Pirgachha','upazila'),('Pirganj','upazila'),('Rangpur Sadar','upazila'),('Taraganj','upazila')) x(n,k) where d.name='Rangpur';
insert into districts(division_id,name) select id,'Thakurgaon' from divisions where name='Rangpur';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Baliadangi','upazila'),('Bhulli','upazila'),('Haripur','upazila'),('Pirganj','upazila'),('Ranisankail','upazila'),('Ruhia','upazila'),('Thakurgaon Sadar','upazila')) x(n,k) where d.name='Thakurgaon';
insert into districts(division_id,name) select id,'Habiganj' from divisions where name='Sylhet';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Ajmiriganj','upazila'),('Bahubal','upazila'),('Baniachong','upazila'),('Chunarughat','upazila'),('Habiganj Sadar','upazila'),('Lakhai','upazila'),('Madhabpur','upazila'),('Nabiganj','upazila'),('Shayestaganj','upazila')) x(n,k) where d.name='Habiganj';
insert into districts(division_id,name) select id,'Moulvibazar' from divisions where name='Sylhet';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Barlekha','upazila'),('Juri','upazila'),('Kamalganj','upazila'),('Kulaura','upazila'),('Moulvibazar Sadar','upazila'),('Rajnagar','upazila'),('Sreemangal','upazila')) x(n,k) where d.name='Moulvibazar';
insert into districts(division_id,name) select id,'Sunamganj' from divisions where name='Sylhet';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Bishwamvarpur','upazila'),('Chhatak','upazila'),('Derai','upazila'),('Dharamapasha','upazila'),('Dowarabazar','upazila'),('Jagannathpur','upazila'),('Jamalganj','upazila'),('Madhyanagar','upazila'),('Shantiganj','upazila'),('Sullah','upazila'),('Sunamganj Sadar','upazila'),('Tahirpur','upazila')) x(n,k) where d.name='Sunamganj';
insert into districts(division_id,name) select id,'Sylhet' from divisions where name='Sylhet';
insert into upazilas(district_id,name,kind) select d.id,x.n,x.k from districts d, (values ('Balaganj','upazila'),('Beanibazar','upazila'),('Bishwanath','upazila'),('Companiganj','upazila'),('Dakshin Surma','upazila'),('Fenchuganj','upazila'),('Golapganj','upazila'),('Gowainghat','upazila'),('Jaintiapur','upazila'),('Kanaighat','upazila'),('Osmani Nagar','upazila'),('Sylhet Sadar','upazila'),('Zakiganj','upazila')) x(n,k) where d.name='Sylhet';
update upazilas u set zone_id=(select id from shipping_zones where name='Inside Dhaka City') from districts d where d.id=u.district_id and d.name='Dhaka' and u.kind='thana';
update districts set zone_id=(select id from shipping_zones where name='Dhaka Suburbs') where name in ('Dhaka','Gazipur','Narayanganj');
insert into shipping_methods(zone_id,name,charge,free_over,eta_min_days,eta_max_days,position)
select id, 'Standard delivery', case name when 'Inside Dhaka City' then 70 when 'Dhaka Suburbs' then 100 else 130 end, 5000,
  case name when 'Inside Dhaka City' then 1 else 2 end, case name when 'Inside Dhaka City' then 2 when 'Dhaka Suburbs' then 3 else 5 end, 1 from shipping_zones;

insert into admin_roles(key,name,description) values ('super_admin','Super Admin','Full access'),('manager','Store Manager','Daily operations'),('fulfilment','Fulfilment','Orders and stock'),('content','Content & Marketing','Storefront and campaigns'),('support','Customer Support','Inbox and customers');
insert into role_permissions select 'super_admin', unnest(array['dashboard.view','products.manage','inventory.manage','orders.manage','payments.manage','customers.manage','marketing.manage','shipping.manage','content.manage','support.manage','reports.view','staff.manage','settings.manage','audit.view']);
insert into role_permissions select 'manager', unnest(array['dashboard.view','products.manage','inventory.manage','orders.manage','payments.manage','customers.manage','marketing.manage','shipping.manage','content.manage','support.manage','reports.view']);
insert into role_permissions select 'fulfilment', unnest(array['dashboard.view','orders.manage','inventory.manage']);
insert into role_permissions select 'content', unnest(array['dashboard.view','content.manage','marketing.manage','products.manage']);
insert into role_permissions select 'support', unnest(array['dashboard.view','support.manage','customers.manage','orders.manage']);

insert into payment_methods(code,name,kind,instructions,is_active,position) values
 ('cod','Cash on Delivery','cod','Pay in cash when your parcel arrives.',true,1),
 ('bkash','bKash (manual)','manual','Send the order total to our bKash number, then submit the transaction ID. We verify every payment by hand.',false,2),
 ('nagad','Nagad (manual)','manual','Send the order total to our Nagad number, then submit the transaction ID.',false,3),
 ('rocket','Rocket (manual)','manual','Send the order total to our Rocket number, then submit the transaction ID.',false,4),
 ('bank','Bank transfer','manual','Transfer the order total to our bank account, then submit the reference.',false,5),
 ('sslcommerz','Card / online payment (SSLCOMMERZ)','gateway','You will be redirected to SSLCOMMERZ to pay securely.',false,6);

insert into settings(key,value,label,group_name,is_public) values
 ('store_name','CUTRUS','Store name','store',true),('tagline','Premium beauty and lifestyle, delivered across Bangladesh','Tagline','branding',true),
 ('support_email','','Support email','store',true),('support_phone','','Support phone','store',true),('address','','Business address','store',true),
 ('facebook_url','','Facebook page URL','store',true),('instagram_url','','Instagram URL','store',true),
 ('seo_title','CUTRUS — Premium beauty and lifestyle in Bangladesh','Default page title','seo',true),
 ('seo_description','Shop skincare, makeup, fragrance, fashion and lifestyle essentials with cash on delivery across Bangladesh.','Default meta description','seo',true),
 ('vat_percent','0','VAT % included in prices (shown on invoices; 0 hides it)','tax',true),('bin_number','','Business identification number (BIN)','tax',true),
 ('return_window_days','7','Return window (days after delivery)','orders',true),
 ('home_greeting_title','Discover Beauty','Mobile home title','branding',true),('home_greeting_sub','Premium beauty, just for you','Mobile home subtitle','branding',true),
 ('footer_note','All prices are in Bangladeshi Taka.','Footer note','branding',true);

insert into categories(name,slug,description,position,is_featured,image_url) values
 ('Skincare','skincare','Cleansers, serums and creams',1,true,'/art/serum.svg'),('Makeup','makeup','Colour and complexion',2,true,'/art/lipstick.svg'),
 ('Fragrance','fragrance','Perfumes and mists',3,true,'/art/perfume.svg'),('Haircare','haircare','Wash, treat and style',4,true,'/art/pump.svg'),
 ('Tools','tools','Brushes and accessories',5,true,'/art/brush.svg'),('Fashion','fashion','Wardrobe for the whole family',6,false,'/art/bag.svg'),
 ('Personal Care','personal-care','Everyday essentials',7,false,'/art/tube.svg'),('Family','family','For children and home',8,false,'/art/jar.svg'),
 ('Lifestyle','lifestyle','Home and gifting',9,false,'/art/candle.svg');

insert into banners(placement,eyebrow,title,body,image_url,cta_label,cta_href,position) values
 ('hero','NEW ARRIVALS','Glow Naturally, Shine Beautifully','Explore our premium beauty collection, curated for you.','/art/hero.svg','Shop Now','/shop?flag=new',1),
 ('hero','SIGNATURE SCENTS','A Fragrance That Stays With You','Discover perfumes and mists for every mood.','/art/hero-2.svg','Explore','/shop?category=fragrance',2),
 ('promo','Special Offer','Beauty Essentials, Thoughtfully Chosen','Tools and colour for your daily ritual','/art/promo.svg','Shop Now','/shop?category=makeup',1),
 ('editorial','THE CUTRUS EDIT','Care is a quiet ritual','Fewer, better things: textures that feel considered, and pieces that earn their place on your shelf.','/art/editorial.svg','Read our story','/pages/about',1);

insert into home_sections(kind,eyebrow,title,body,position) values
 ('categories','','Shop by category','',1),('best_sellers','','Best Sellers','',2),('promo','','','',3),('new_arrivals','Just in','New Arrivals','',4),
 ('collections','Curated','Featured Collections','',5),('offers','Limited','Special Offers','',6),('featured','Our picks','Recommended for You','',7),
 ('trending','Now','Trending','',8),('seasonal','Season','Seasonal Edit','',9),('editorial','','','',10),
 ('intro','Our promise','Premium, without the pretence','CUTRUS is a single store: every product is selected, held and shipped by us.',11),
 ('trust','','Shop with confidence','',12),('newsletter','','Letters from CUTRUS','New arrivals and offers, occasionally. Unsubscribe whenever you like.',13);

insert into nav_links(location,group_label,label,href,position) values
 ('header','','Shop','/shop',1),('header','','New Arrivals','/shop?flag=new',2),('header','','Offers','/shop?sale=1',3),('header','','About','/pages/about',4),
 ('footer','Shop','All products','/shop',1),('footer','Shop','Categories','/categories',2),('footer','Shop','Offers','/shop?sale=1',3),
 ('footer','Help','Track order','/track',4),('footer','Help','Customer support','/pages/support',5),('footer','Help','Contact','/contact',6),('footer','Help','FAQ','/pages/faq',7),
 ('footer','Company','About us','/pages/about',8),('footer','Company','Privacy policy','/pages/privacy',9),('footer','Company','Terms','/pages/terms',10),
 ('footer','Company','Shipping policy','/pages/shipping',11),('footer','Company','Returns & refunds','/pages/returns',12);

insert into pages(slug,title,body) values ('about','About CUTRUS','CUTRUS is a single-brand store for Bangladesh, built around a women-first shopping experience that also serves men, children and the whole household.

## What we sell
Skincare, makeup, fragrance, haircare, tools, fashion, personal care and lifestyle pieces. We own and manage every listing. There are no third-party sellers.

## How we work
We show the real stock we hold, confirm each order, and verify every manual payment by hand before we treat it as paid.'),
('faq','Frequently Asked Questions','## Do I need an account?
No. Guest checkout is the default. An account lets you keep addresses, a wishlist and order history.

## How can I pay?
Cash on Delivery, and any other method shown at checkout.

## When is a bKash, Nagad, Rocket or bank payment confirmed?
After our team matches your transaction ID against our records. Until then your order shows as awaiting verification.

## How do I track an order?
Use Track Order with your order number and the mobile number used at checkout.

## Can I cancel?
You can request cancellation before the order is shipped.'),
('privacy','Privacy Policy','## What we collect
Your name, mobile number, email if you give it, delivery address, order history and payment references.

## Why
To process and deliver orders, verify payments, answer you and meet legal obligations. We send newsletters only if you subscribe.

## Cookies
We use essential cookies for your bag, wishlist and sign-in session.

## Sharing
Delivery partners and payment providers receive only what they need. We do not sell personal data.

## Your choices
Contact us to access, correct or delete your information, subject to records we must keep.'),
('terms','Terms and Conditions','## Orders
An order is an offer to buy. We may decline or cancel it if an item is unavailable, a price is plainly wrong, or we cannot verify payment or contact you.

## Prices
Prices are in Bangladeshi Taka. The total shown at checkout, including delivery, is the amount due.

## Payments
Manual payments count only once verified. Submitting a transaction ID is not proof of payment.

## Acceptable use
Do not misuse the site, attempt unauthorised access or place fraudulent orders.

## Law
These terms are governed by the laws of Bangladesh.'),
('shipping','Shipping Policy','## Coverage
We deliver within Bangladesh only.

## Charges and times
Charges and estimated delivery windows depend on your area and are shown at checkout before you confirm. Estimates are not guarantees.

## Receiving your parcel
Keep your phone reachable. Check the parcel is sealed when it arrives.'),
('returns','Return and Refund Policy','## Window
You can request a return within the return window after delivery (7 days unless stated otherwise).

## Condition
Items must be unused, sealed and in original packaging. For hygiene reasons opened cosmetics and personal care items cannot be returned unless faulty or wrong.

## Refunds
After we receive and check the item, we send approved refunds to an agreed mobile wallet or bank account and record the reference on your order.'),
('support','Customer Support','We are here to help with orders, products and returns.

- Track an order from the Track Order page.
- Request a cancellation or return from your order page.
- Send us a message from the Contact page.');
