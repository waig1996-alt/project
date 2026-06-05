u = User.find_by(username: 'root')
if u.nil?
  u = User.new(username: 'root', email: 'root@example.com', name: 'Administrator', password: 'password123', password_confirmation: 'password123', admin: true)
  u.skip_confirmation!; u.save!(validate: false)
else
  u.password = 'password123'; u.password_confirmation = 'password123'; u.save!(validate: false)
end

a = User.find_by(username: 'gitlab_admin')
if a.nil?
  a = User.new(username: 'gitlab_admin', email: 'a@e.com', name: 'Admin', password: 'P@ssw0rd123', password_confirmation: 'P@ssw0rd123', admin: true)
  a.skip_confirmation!; a.save!(validate: false)
  Namespace.create!(name: 'gitlab_admin', path: 'gitlab_admin', owner: a) unless a.namespace
else
  a.password = 'P@ssw0rd123'; a.password_confirmation = 'P@ssw0rd123'; a.save!(validate: false)
end

t = PersonalAccessToken.find_or_create_by(user: a, name: 'dashboard') { |x| x.scopes = [:api] }
t.save!(validate: false) if t.new_record?
puts "ADMIN_TOKEN=#{t.token}"

r = Ci::Runner.find_by(description: 'taskflow-runner')
if r.nil?
  r = Ci::Runner.new(description: 'taskflow-runner', active: true, run_untagged: true)
  r.save!(validate: false)
end
puts "RUNNER_TOKEN=#{r.token}"