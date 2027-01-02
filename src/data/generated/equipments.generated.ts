/* AUTO-GENERATED FROM cores/EQUIPMENTS.md — DO NOT EDIT MANUALLY */
export interface EquipmentWeaponOverride {
  name: string;
  viName: string;
  level: number;
  atkMin: number;
  atkMax: number;
  description: string;
}

export interface EquipmentArmorOverride {
  name: string;
  viName: string;
  level: number;
  defense: number;
  description: string;
}

export interface EquipmentAccessoryOverride {
  slot: 'ring' | 'necklace';
  name: string;
  viName: string;
  level: number;
  description: string;
}

export const EQUIPMENT_BALANCE_SCALES_FROM_CORE = {
  "weaponAffixScale": 1,
  "armorAffixScale": 1
};

export const EQUIPMENT_WEAPON_OVERRIDES: Record<string, EquipmentWeaponOverride> = {
  "wp_sharp_01": {
    "name": "Kitchen Blade",
    "viName": "Thái Đao Quỷ Ảnh",
    "level": 1,
    "atkMin": 14,
    "atkMax": 16,
    "description": "A typical chopper used as a prop by ghost to scare people."
  },
  "wp_sharp_02": {
    "name": "Powerful Pierce",
    "viName": "Lợi Bút Phá Phong",
    "level": 6,
    "atkMin": 19,
    "atkMax": 23,
    "description": "A pencil used for both writing and stabbing people."
  },
  "wp_sharp_03": {
    "name": "Bone Piercer",
    "viName": "Cốt Thích Huyết Đao",
    "level": 11,
    "atkMin": 27,
    "atkMax": 32,
    "description": "Bone Piercer inflicts enemies with a piercing wound that won't stop bleeding."
  },
  "wp_sharp_04": {
    "name": "Trendy Trident",
    "viName": "Tam Xoa Ngọc Kích",
    "level": 16,
    "atkMin": 34,
    "atkMax": 41,
    "description": "A delicate dining tool that functions as a useful weapon."
  },
  "wp_sharp_05": {
    "name": "Windstrike Saber",
    "viName": "Phong Trảm Đao",
    "level": 21,
    "atkMin": 42,
    "atkMax": 51,
    "description": "Blade even cleave the oncoming winds in half."
  },
  "wp_sharp_06": {
    "name": "Severing Slash",
    "viName": "Đoạn Tình Ma Kiếm",
    "level": 26,
    "atkMin": 50,
    "atkMax": 60,
    "description": "Magic Sword used to sever friendships and betraying parties. The Rumor of a curse is imbued in its blade."
  },
  "wp_sharp_07": {
    "name": "Swift Slicer",
    "viName": "Tật Quang Lợi Kiếm",
    "level": 31,
    "atkMin": 59,
    "atkMax": 71,
    "description": "A gleaming surface whose piercing rays seemingly slice everyhing to shreds."
  },
  "wp_sharp_08": {
    "name": "Cloudflow Sword",
    "viName": "Lưu Vân Hoa Kiếm",
    "level": 36,
    "atkMin": 67,
    "atkMax": 82,
    "description": "Blossom patterns adorn the sword blade, a rare artifact."
  },
  "wp_sharp_09": {
    "name": "Sunset Pierce",
    "viName": "Lạc Nhật Xuyên Dương",
    "level": 41,
    "atkMin": 77,
    "atkMax": 93,
    "description": "Even the sun is blotted out when Sunset Pierce is wielded in a frenzy."
  },
  "wp_sharp_10": {
    "name": "Kikumon Sword",
    "viName": "Cúc Văn Linh Kiếm",
    "level": 46,
    "atkMin": 86,
    "atkMax": 105,
    "description": "Blade forged from metal enchanted with blossom runes, exceedingly sharp."
  },
  "wp_sharp_11": {
    "name": "Jadeshade Sword",
    "viName": "Bích Ảnh Hàn Kiếm",
    "level": 51,
    "atkMin": 96,
    "atkMax": 117,
    "description": "Forged from jade and froststeel. Its blade is clear like a reflection."
  },
  "wp_sharp_12": {
    "name": "Nether Slash",
    "viName": "U Minh Ma Trảm",
    "level": 56,
    "atkMin": 106,
    "atkMax": 130,
    "description": "Forged from nethersteel, where it must draw its first kill from a demon before being truly complete."
  },
  "wp_sharp_13": {
    "name": "Cloudbreak Blade",
    "viName": "Phá Vân Bảo Đao",
    "level": 61,
    "atkMin": 117,
    "atkMax": 143,
    "description": "Slice through metal like mud. Cloudbreak Blade's namesake suggests that its cutting ability is akin to slicing clouds into bits."
  },
  "wp_sharp_14": {
    "name": "Bloodfield Saber",
    "viName": "Huyết Vực Chiến Đao",
    "level": 66,
    "atkMin": 129,
    "atkMax": 156,
    "description": "Drew blood from countless enemies to a point where the bloodstains on the blade can't be removed."
  },
  "wp_sharp_15": {
    "name": "Fishbone Sword",
    "viName": "Long Ngư Cốt Kiếm",
    "level": 71,
    "atkMin": 139,
    "atkMax": 170,
    "description": "Made of the spine of an abyssal marine fish and pure gold, and tempered with nethersteel.A rare artifact."
  },
  "wp_sharp_16": {
    "name": "GoldBack Saber",
    "viName": "Kim Bối Thần Đao",
    "level": 76,
    "atkMin": 151,
    "atkMax": 184,
    "description": "????????????????????????????????????????"
  },
  "wp_blunt_01": {
    "name": "Dogsmasher",
    "viName": "Mộc Bổng Khu Khuyển",
    "level": 1,
    "atkMin": 14,
    "atkMax": 16,
    "description": "Wooden bat to drive off dogs with, low damage."
  },
  "wp_blunt_02": {
    "name": "Wolf Fang Bat",
    "viName": "Lang Nha Thiết Bổng",
    "level": 6,
    "atkMin": 19,
    "atkMax": 23,
    "description": "A rusty iron bat, looks disgusting."
  },
  "wp_blunt_03": {
    "name": "Hammer of Blessing",
    "viName": "Tịch Tà Pháp Chùy",
    "level": 11,
    "atkMin": 27,
    "atkMax": 32,
    "description": "Item used by all, removes various types of filth."
  },
  "wp_blunt_04": {
    "name": "Mythbeast Bat",
    "viName": "Thần Thú Cự Bổng",
    "level": 16,
    "atkMin": 34,
    "atkMax": 41,
    "description": "Those who wield Mythbeast Bat are said to possess urivaled Great Strength."
  },
  "wp_blunt_05": {
    "name": "Earthshaker Hammer",
    "viName": "Chấn Sơn Thạch Chùy",
    "level": 21,
    "atkMin": 42,
    "atkMax": 51,
    "description": "With willpower, even a small stone hammer can be used to pave a road along a mountain."
  },
  "wp_blunt_06": {
    "name": "Punching Bat",
    "viName": "Trọng Quyền Thiết Bổng",
    "level": 26,
    "atkMin": 50,
    "atkMax": 60,
    "description": "The punch from heavy fist is a force to be reckoned with."
  },
  "wp_blunt_07": {
    "name": "Starlight Staff",
    "viName": "Tinh Quang Pháp Trượng",
    "level": 31,
    "atkMin": 59,
    "atkMax": 71,
    "description": "Witches love using their magic staffs to rap black cats on their heads."
  },
  "wp_blunt_08": {
    "name": "Octagon Hammer",
    "viName": "Bát Giác Võ Chùy",
    "level": 36,
    "atkMin": 67,
    "atkMax": 82,
    "description": "Only thoes learned of martial arts are familiar with the Octagon Hammer."
  },
  "wp_blunt_09": {
    "name": "Pumpkin Hammer",
    "viName": "U Hồn Qua Chùy",
    "level": 41,
    "atkMin": 77,
    "atkMax": 93,
    "description": "A pumpkin that scares even the jeebies ou of a demon."
  },
  "wp_blunt_10": {
    "name": "Bramble Bat",
    "viName": "Kinh Cức Phá Giáp",
    "level": 46,
    "atkMin": 86,
    "atkMax": 105,
    "description": "Bramble Bat is deadly enough to punch holes in the toughest armors."
  },
  "wp_blunt_11": {
    "name": "Rhapsody Hammer",
    "viName": "Bách Tấn Cuồng Chùy",
    "level": 51,
    "atkMin": 96,
    "atkMax": 117,
    "description": "Even if not as heavy as the exaggerated \"100 tons\" labeled on it, a seasoned strongman is still needed to wield Rhapsody Hammer effortlessly."
  },
  "wp_blunt_12": {
    "name": "Dragonfang Hammer",
    "viName": "Long Nha Cự Chùy",
    "level": 56,
    "atkMin": 106,
    "atkMax": 130,
    "description": "Basicaly there's no weapon that can put even the slightest dent in a Dragonfang Hammer forged from dragon fangs."
  },
  "wp_blunt_13": {
    "name": "Skyshock Pierce",
    "viName": "Kinh Thiên Lôi Chùy",
    "level": 61,
    "atkMin": 117,
    "atkMax": 143,
    "description": "Skyshock Pierce emits a screeching sound that pierces the heavens when attacks."
  },
  "wp_blunt_14": {
    "name": "Wildhammer",
    "viName": "Cuồng Ma Chiến Chùy",
    "level": 66,
    "atkMin": 129,
    "atkMax": 156,
    "description": "A Rumorary weapon wielded by Demon Wildhammer."
  },
  "wp_blunt_15": {
    "name": "???????????",
    "viName": "Chưa rõ tên (Lv.71)",
    "level": 71,
    "atkMin": 139,
    "atkMax": 170,
    "description": "?????????????????????????????????????"
  },
  "wp_blunt_16": {
    "name": "???????????",
    "viName": "Chưa rõ tên (Lv.76)",
    "level": 76,
    "atkMin": 151,
    "atkMax": 184,
    "description": "?????????????????????????????????????"
  },
  "wp_fist_01": {
    "name": "Swiping Fists",
    "viName": "Khinh Phong Quyền Sáo",
    "level": 1,
    "atkMin": 14,
    "atkMax": 16,
    "description": "Those swiped by Swiping Fists will feel the incessant itch."
  },
  "wp_fist_02": {
    "name": "Sharp Bladeclaw",
    "viName": "Nhận Trảo Đoản Đao",
    "level": 6,
    "atkMin": 19,
    "atkMax": 23,
    "description": "Draws blood once Sharp Bladeclaw strikes."
  },
  "wp_fist_03": {
    "name": "Ravenous Wolfclaw",
    "viName": "Ngạ Lang Lợi Trảo",
    "level": 11,
    "atkMin": 27,
    "atkMax": 32,
    "description": "Ravenous Wolfclaw possesses amazing lethality."
  },
  "wp_fist_04": {
    "name": "Banana Fists",
    "viName": "Hoàng Tiêu Quyền",
    "level": 16,
    "atkMin": 34,
    "atkMax": 41,
    "description": "Banana Fists deals normal damage, but its sliminess is a headache for enemies."
  },
  "wp_fist_05": {
    "name": "Azure Fistblade",
    "viName": "Thương Hải Quyền Nhận",
    "level": 21,
    "atkMin": 42,
    "atkMax": 51,
    "description": "Azure Fistblade is imbued with the power of water, said to invoke the attack of a tsunami each time it attacks."
  },
  "wp_fist_06": {
    "name": "Shadow Claw",
    "viName": "U Ảnh Hắc Trảo",
    "level": 26,
    "atkMin": 50,
    "atkMax": 60,
    "description": "Shadow Claw lashed out from the shadows, dealing a fatal blow to its victim."
  },
  "wp_fist_07": {
    "name": "Grizzly Claw",
    "viName": "Cự Hùng Phá Lực",
    "level": 31,
    "atkMin": 59,
    "atkMax": 71,
    "description": "Grizzly Claw possesses the Great Strength of a bear. Those who are slaapped by it will easily knock them a distance away."
  },
  "wp_fist_08": {
    "name": "Red Lotus Claw",
    "viName": "Hồng Liên Hỏa Trảo",
    "level": 36,
    "atkMin": 67,
    "atkMax": 82,
    "description": "Red Lotus Claw possesses the power of fire, akin to setting enemies aflame."
  },
  "wp_fist_09": {
    "name": "Silvershark Claw",
    "viName": "Ngân Sa Nha Trảo",
    "level": 41,
    "atkMin": 77,
    "atkMax": 93,
    "description": "Silvershark crafter from the fang of the king of the ocean. Its materials are rare."
  },
  "wp_fist_10": {
    "name": "Windling Claw",
    "viName": "Tật Phong Linh Trảo",
    "level": 46,
    "atkMin": 86,
    "atkMax": 105,
    "description": "Windling Claw is imbued with the power of the wind, coveted by all who pursue unrivaled dexterity."
  },
  "wp_fist_11": {
    "name": "Flywing Claw",
    "viName": "Phi Dực Cốt Trảo",
    "level": 51,
    "atkMin": 96,
    "atkMax": 117,
    "description": "Flywing Claw is forged from the bones of ferocious birds of old. Light but sharp."
  },
  "wp_fist_12": {
    "name": "Anchor Fists",
    "viName": "Hải Miêu Trọng Quyền",
    "level": 56,
    "atkMin": 106,
    "atkMax": 130,
    "description": "Anchor Fist's namesake originates from its brutal force that is comparable to the thrashing waves of the sea. Enemies are hardpressed to block its attacks"
  },
  "wp_fist_13": {
    "name": "Demon Rune Claw",
    "viName": "Ma Văn Huyết Trảo",
    "level": 61,
    "atkMin": 117,
    "atkMax": 143,
    "description": "The runes of Anchor Fists are carved from previously boiled demonblood, imbuing it with demonic Great Strength."
  },
  "wp_fist_14": {
    "name": "Respected Claw",
    "viName": "Độc Cức Linh Trảo",
    "level": 66,
    "atkMin": 129,
    "atkMax": 156,
    "description": "Respected Claw is forged from enchnted steel and poisonous thorns."
  },
  "wp_fist_15": {
    "name": "Pincer Fists",
    "viName": "Cự Giải Thiết Kìm",
    "level": 71,
    "atkMin": 139,
    "atkMax": 170,
    "description": "Pincer Fist is crafted from the shell of a crab monster, it easily snips throught enemy armor."
  },
  "wp_fist_16": {
    "name": "Streamray Claw",
    "viName": "Lưu Quang Lôi Trảo",
    "level": 76,
    "atkMin": 151,
    "atkMax": 184,
    "description": "The only way to see Streamray Claw's glimmer when it strikes is when your armor has been split apart by it."
  }
};

export const EQUIPMENT_ARMOR_OVERRIDES: Record<string, EquipmentArmorOverride> = {
  "ar_helm_01": {
    "name": "Child's Hat",
    "viName": "Đồng Tử Thảo Mão",
    "level": 3,
    "defense": 24,
    "description": "Hat patterned with adorable pictures. Worn by village children."
  },
  "ar_helm_02": {
    "name": "Ironwok Hat",
    "viName": "Thiết Oa Đấu Lạp",
    "level": 13,
    "defense": 34,
    "description": "An iron wok used for cooking, doesn't provide much defense."
  },
  "ar_helm_03": {
    "name": "Light Leather Hat",
    "viName": "Khinh Bì Liệp Mão",
    "level": 23,
    "defense": 44,
    "description": "Leather Hat crafted from ordinary hide, regulaly worn by hunters."
  },
  "ar_helm_04": {
    "name": "Veiled Faceguard",
    "viName": "Ẩn Ảnh Diện Giáp",
    "level": 33,
    "defense": 55,
    "description": "Basic ninja wear. Hides it's wearer's tracks during movement."
  },
  "ar_helm_05": {
    "name": "Flamecloud Hat",
    "viName": "Hỏa Vân Chiến Khôi",
    "level": 43,
    "defense": 65,
    "description": "Battle Helm is crafted from the flamecloud ores of lave, provides excellent defense."
  },
  "ar_helm_06": {
    "name": "Catspring Helm",
    "viName": "Linh Báo Dực Khôi",
    "level": 53,
    "defense": 75,
    "description": "Helm is crafted to imitate the hunting panther's grace, bestowing its wearer with great agility."
  },
  "ar_helm_07": {
    "name": "Netherchill Battle Helm",
    "viName": "U Hàn Chiến Khôi",
    "level": 63,
    "defense": 86,
    "description": "Netherchill Battle helm with the emanated netherfrost aura is not tolerable by most. Only those of hardened constitution can do this."
  }
};

export const EQUIPMENT_ACCESSORY_OVERRIDES: Record<string, EquipmentAccessoryOverride> = {
  "ac_ring_01": {
    "slot": "ring",
    "name": "Brass Band",
    "viName": "Đồng Giới Sơ Tâm",
    "level": 5,
    "description": "Nhẫn đồng giản dị của tân tu nhập môn."
  },
  "ac_ring_02": {
    "slot": "ring",
    "name": "Jade Signet",
    "viName": "Thanh Ngọc Giới",
    "level": 15,
    "description": "Nhẫn ngọc xanh giúp tĩnh tâm tụ khí."
  },
  "ac_ring_03": {
    "slot": "ring",
    "name": "Spiritstone Ring",
    "viName": "Linh Thạch Chỉ Hoàn",
    "level": 25,
    "description": "Khảm mảnh linh thạch thượng phẩm dẫn linh cơ."
  },
  "ac_ring_04": {
    "slot": "ring",
    "name": "Bloodiron Ring",
    "viName": "Huyết Thiết Chiến Giới",
    "level": 35,
    "description": "Rèn từ huyết thiết ẩn chứa sát khí chiến trường."
  },
  "ac_ring_05": {
    "slot": "ring",
    "name": "Cloudseal Ring",
    "viName": "Vân Ấn Linh Giới",
    "level": 45,
    "description": "Khắc cổ vân phù, tương truyền tăng cơ duyên đột phá."
  },
  "ac_ring_06": {
    "slot": "ring",
    "name": "Astral Band",
    "viName": "Tinh Thần Đạo Giới",
    "level": 55,
    "description": "Hút lấy tinh quang thiên ngoại, hộ thân vững chắc."
  },
  "ac_ring_07": {
    "slot": "ring",
    "name": "Primordial Ring",
    "viName": "Hỗn Nguyên Thần Giới",
    "level": 65,
    "description": "Chí bảo giới chỉ ẩn giấu linh vận thái cổ."
  },
  "ac_neck_01": {
    "slot": "necklace",
    "name": "Hemp Charm",
    "viName": "Thảo Mộc Hộ Thân Phù",
    "level": 8,
    "description": "Dây bện cỏ linh đeo cổ xua tà bình an."
  },
  "ac_neck_02": {
    "slot": "necklace",
    "name": "Silver Pendant",
    "viName": "Ngân Nguyệt Bội",
    "level": 18,
    "description": "Mặt bạc khắc trăng non làm dịu thần thức."
  },
  "ac_neck_03": {
    "slot": "necklace",
    "name": "Azure Bead Necklace",
    "viName": "Bích Châu Linh Liên",
    "level": 28,
    "description": "Chuỗi hạt bích ngọc điều hòa nguyên lực quanh thân."
  },
  "ac_neck_04": {
    "slot": "necklace",
    "name": "Flameheart Amulet",
    "viName": "Hỏa Tâm Hộ Uyển Bội",
    "level": 38,
    "description": "Ngọc bội mang hơi ấm địa tâm giữ vững sinh cơ."
  },
  "ac_neck_05": {
    "slot": "necklace",
    "name": "Thunderjade Pendant",
    "viName": "Lôi Ngọc Hạng Liên",
    "level": 48,
    "description": "Tích tụ dư uy lôi kiếp kích thích xuất chiêu."
  },
  "ac_neck_06": {
    "slot": "necklace",
    "name": "Dragonbone Necklace",
    "viName": "Long Cốt Cổ Liên",
    "level": 58,
    "description": "Kết từ mảnh xương giao long tụ tài nạp phúc."
  },
  "ac_neck_07": {
    "slot": "necklace",
    "name": "Heavenpath Necklace",
    "viName": "Thiên Đạo Linh Liên",
    "level": 68,
    "description": "Đạo liên huyền ảo thông linh thiên địa."
  }
};
