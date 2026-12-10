using System;

namespace PatangKapoChe
{
    [Serializable] public class PlayerDto { public string username, display_name, equipped_kite; public int level, experience, season_points; public long coins; }
    [Serializable] public class KiteDto { public string code, name, rarity; public int price, unlock_level; }
    [Serializable] public class KiteListDto { public KiteDto[] items; }
    [Serializable] public class InventoryDto { public string[] kites; public string equipped; public long coins; }
    [Serializable] public class RewardDto { public string result; public int score, reward_coins, reward_xp, level; public long coins; }
    [Serializable] public class MissionDto { public string mission; public int target, progress, reward_coins; public bool claimed, claimable; }
    [Serializable] public class MissionListDto { public MissionDto[] items; }
    [Serializable] public class DailyStatusDto { public bool claimed_today; public int streak, next_reward; }
    [Serializable] public class ErrorDto { public string error; }
}
