
# 添加所有文件
git add .

# 创建初始提交
git commit -m "初始提交: 键盘主项目"

# 添加远程仓库
git remote add origin https://github.com/papaya423/YuehWeb.git

# 验证远程
git remote -v
# 应该显示：
# origin  https://github.com/papaya423/YuehWeb.git (fetch)
# origin  https://github.com/papaya423/YuehWeb.git (push)
git push -u origin main --force